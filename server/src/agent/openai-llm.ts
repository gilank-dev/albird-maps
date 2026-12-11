import type { LlmClient, LlmMessage, LlmReply, ToolCall, ToolSpec } from "./llm.js";

export type OpenAiEndpoint = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

export type OpenAiLlmOptions = {
  primary: OpenAiEndpoint;
  fallback?: OpenAiEndpoint;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

type WireToolCall = {
  id?: string;
  type?: string;
  function?: { name?: string; arguments?: string };
  [key: string]: unknown;
};

type WireResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: WireToolCall[];
    };
  }>;
  error?: { message?: string };
};

/** Remove unsupported JSON Schema keywords (like $schema / additionalProperties) recursively for Gemini compatibility. */
function sanitizeSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(sanitizeSchema);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === "$schema" || k === "additionalProperties") continue;
    out[k] = sanitizeSchema(v);
  }
  return out;
}

function toWireMessages(messages: LlmMessage[]): Record<string, unknown>[] {
  return messages.map((m) => {
    if (m.role === "assistant") {
      return {
        role: "assistant",
        content: m.content ?? null,
        ...(m.toolCalls && m.toolCalls.length > 0
          ? {
              tool_calls: m.toolCalls.map((tc) => ({
                id: tc.id,
                type: "function",
                function: {
                  name: tc.name,
                  arguments: JSON.stringify(tc.arguments ?? {}),
                },
                ...(tc.providerMeta ?? {}),
              })),
            }
          : {}),
      };
    }
    if (m.role === "tool") {
      return {
        role: "tool",
        tool_call_id: m.toolCallId,
        name: m.name,
        content: m.content,
      };
    }
    return { role: m.role, content: m.content };
  });
}

function parseWireReply(data: WireResponse): LlmReply {
  const msg = data.choices?.[0]?.message;
  if (!msg) throw new Error(data.error?.message || "LLM returned empty choices");
  const toolCalls: ToolCall[] = [];
  for (const tc of msg.tool_calls ?? []) {
    const fnName = tc.function?.name;
    if (!fnName) continue;
    let parsedArgs: Record<string, unknown> = {};
    if (typeof tc.function?.arguments === "string" && tc.function.arguments.trim()) {
      try {
        parsedArgs = JSON.parse(tc.function.arguments) as Record<string, unknown>;
      } catch {
        parsedArgs = {};
      }
    }
    const meta: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(tc)) {
      if (k !== "id" && k !== "type" && k !== "function") meta[k] = v;
    }
    toolCalls.push({
      id: tc.id || `tc-${toolCalls.length + 1}`,
      name: fnName,
      arguments: parsedArgs,
      ...(Object.keys(meta).length > 0 ? { providerMeta: meta } : {}),
    });
  }
  return {
    ...(typeof msg.content === "string" && msg.content ? { content: msg.content } : {}),
    toolCalls,
  };
}

class RetryableHttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/**
 * OpenAI-compatible chat completions client (primary Gemini endpoint, optional fallback).
 * Endpoint selection is locked once the first turn succeeds, so provider-specific
 * thought signatures (`extra_content`) never cross between providers mid-run.
 */
export class OpenAiCompatibleLlm implements LlmClient {
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;
  private activeEndpoint: OpenAiEndpoint | undefined;

  constructor(private readonly opts: OpenAiLlmOptions) {
    this.fetchFn = opts.fetchImpl ?? fetch;
    this.timeoutMs = opts.timeoutMs ?? 20_000;
  }

  private async callEndpoint(
    ep: OpenAiEndpoint,
    messages: LlmMessage[],
    tools: ToolSpec[],
    signal?: AbortSignal,
  ): Promise<LlmReply> {
    const url = `${ep.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const body = JSON.stringify({
      model: ep.model,
      messages: toWireMessages(messages),
      tools: tools.map((t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: sanitizeSchema(t.parameters),
        },
      })),
      tool_choice: "auto",
      temperature: 0.2,
    });

    const runOnce = async (): Promise<LlmReply> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error("LLM timeout")), this.timeoutMs);
      const onParentAbort = () => controller.abort(signal?.reason);
      signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        const res = await this.fetchFn(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${ep.apiKey}`,
          },
          body,
          signal: controller.signal,
        });
        const text = await res.text();
        let json: WireResponse = {};
        try {
          json = text ? (JSON.parse(text) as WireResponse) : {};
        } catch {
          json = {};
        }
        if (!res.ok) {
          const msg = json.error?.message || `HTTP ${res.status}`;
          if (res.status === 429 || res.status >= 500) {
            throw new RetryableHttpError(res.status, msg);
          }
          throw new Error(msg);
        }
        return parseWireReply(json);
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onParentAbort);
      }
    };

    try {
      return await runOnce();
    } catch (err) {
      if (signal?.aborted) throw err;
      const shouldRetry = err instanceof RetryableHttpError ? err.status >= 500 : err instanceof TypeError;
      if (shouldRetry) {
        return await runOnce();
      }
      throw err;
    }
  }

  async complete(messages: LlmMessage[], tools: ToolSpec[], signal?: AbortSignal): Promise<LlmReply> {
    if (this.activeEndpoint) {
      return this.callEndpoint(this.activeEndpoint, messages, tools, signal);
    }

    try {
      const reply = await this.callEndpoint(this.opts.primary, messages, tools, signal);
      this.activeEndpoint = this.opts.primary;
      return reply;
    } catch (err) {
      if (signal?.aborted || !this.opts.fallback) throw err;
      const retryableFallback =
        err instanceof RetryableHttpError ||
        (err instanceof Error && /timeout|abort|network|fetch/i.test(err.message));
      if (!retryableFallback) throw err;
      const reply = await this.callEndpoint(this.opts.fallback, messages, tools, signal);
      this.activeEndpoint = this.opts.fallback;
      return reply;
    }
  }
}
