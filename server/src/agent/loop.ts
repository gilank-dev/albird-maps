import type { AuditEntry, AuditKind, Plan } from "../domain/types.js";
import type { Providers } from "../providers/types.js";
import { executeTool, toolSpecs } from "../tools/registry.js";
import type { Session } from "../tools/session.js";
import type { LlmClient, LlmMessage } from "./llm.js";
import { NUDGE, systemPrompt, userMessage } from "./prompt.js";

export const DEFAULT_MAX_ITERATIONS = 8;

export type AgentResult = { ok: true; plan: Plan } | { ok: false; error: string };

export type RunAgentOptions = {
  session: Session;
  llm: LlmClient;
  providers: Providers;
  onAudit: (entry: AuditEntry) => void;
  maxIterations?: number;
  signal?: AbortSignal;
  now?: () => number;
};

const MODE_LABEL = { "driving-car": "motor/mobil", "cycling-regular": "sepeda", "foot-walking": "jalan kaki" } as const;

function clip(s: string, n = 240): string {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 3)}...` : one;
}

/**
 * Reasoning loop: the LLM picks tools, the server executes them and validates the
 * final proposal with the deterministic guard. Always ends at a gate entry.
 */
export async function runAgent(opts: RunAgentOptions): Promise<AgentResult> {
  const { session: s, llm, providers, onAudit, signal } = opts;
  const now = opts.now ?? Date.now;
  const maxIterations = opts.maxIterations ?? DEFAULT_MAX_ITERATIONS;
  const audit = (kind: AuditKind, text: string, extra: { name?: string; ok?: boolean } = {}) =>
    onAudit({ t: now(), kind, text, ...extra });
  const finish = (r: AgentResult): AgentResult => {
    if (r.ok) audit("gate", "Rencana siap. Menunggu persetujuan pengguna.", { ok: true });
    else audit("gate", r.error, { ok: false });
    return r;
  };

  audit(
    "intent",
    `Niat: "${clip(s.intent, 160)}". Tujuan terkunci: ${s.destination.name}. Batas telat ${Math.round(s.detourBudgetS / 60)} mnt, ${MODE_LABEL[s.mode]}.`,
  );

  const tools = toolSpecs();
  const messages: LlmMessage[] = [
    { role: "system", content: systemPrompt(s.locale) },
    { role: "user", content: userMessage(s) },
  ];
  const env = { session: s, providers };

  for (let iter = 0; iter < maxIterations; iter++) {
    if (signal?.aborted) return finish({ ok: false, error: "Perencanaan dibatalkan." });

    let reply;
    try {
      reply = await llm.complete(messages, tools, signal);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return finish({ ok: false, error: `Gagal menghubungi model AI: ${clip(msg, 160)}` });
    }

    messages.push({
      role: "assistant",
      ...(reply.content ? { content: reply.content } : {}),
      ...(reply.toolCalls.length ? { toolCalls: reply.toolCalls } : {}),
    });
    if (reply.content?.trim()) audit("agent", clip(reply.content));

    if (reply.toolCalls.length === 0) {
      messages.push({ role: "user", content: NUDGE });
      continue;
    }

    for (const tc of reply.toolCalls) {
      audit("tool_call", `${tc.name}(${clip(JSON.stringify(tc.arguments ?? {}), 160)})`, { name: tc.name });
      const out = await executeTool(tc.name, tc.arguments, env);
      if (out.guard) {
        const g = out.guard;
        audit("guard", g.ok ? `Lolos: tujuan terkunci, +${Math.round(g.delayS / 60)} mnt dalam batas` : `${g.code}: ${g.message}`, {
          name: tc.name,
          ok: g.ok,
        });
      }
      audit("tool_result", out.summary, { name: tc.name, ok: out.ok });
      messages.push({ role: "tool", toolCallId: tc.id, name: tc.name, content: JSON.stringify(out.result) });
      if (out.plan) return finish({ ok: true, plan: out.plan });
    }
  }

  return finish({
    ok: false,
    error: `Agen belum menemukan rencana yang valid dalam ${maxIterations} langkah. Coba naikkan batas telat atau ubah niat.`,
  });
}
