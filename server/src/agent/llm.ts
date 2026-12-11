/** Provider-neutral chat + tool-calling types. Implemented by ScriptedLlm (tests) and real clients. */

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  /** Opaque provider metadata (e.g. Gemini extra_content / thought signature) echoed back verbatim. */
  providerMeta?: Record<string, unknown>;
};

export type LlmMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content?: string; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; name: string; content: string };

export type ToolSpec = {
  name: string;
  description: string;
  /** JSON Schema of the arguments object. */
  parameters: Record<string, unknown>;
};

export type LlmReply = {
  content?: string;
  toolCalls: ToolCall[];
};

export interface LlmClient {
  complete(messages: LlmMessage[], tools: ToolSpec[], signal?: AbortSignal): Promise<LlmReply>;
}
