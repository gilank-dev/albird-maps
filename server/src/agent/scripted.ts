import type { LlmClient, LlmMessage, LlmReply } from "./llm.js";

/** A fixed reply, or a function that builds one from the conversation so far. */
export type ScriptStep = Partial<LlmReply> | ((messages: LlmMessage[]) => Partial<LlmReply>);

let seq = 0;

/** Convenience: a reply containing exactly one tool call. */
export function call(name: string, args: Record<string, unknown>): LlmReply {
  seq += 1;
  return { toolCalls: [{ id: `call-${seq}`, name, arguments: args }] };
}

/** Deterministic LLM for tests: replays a script, one step per completion. */
export class ScriptedLlm implements LlmClient {
  calls = 0;
  constructor(private readonly steps: ScriptStep[]) {}

  async complete(messages: LlmMessage[]): Promise<LlmReply> {
    const step = this.steps[this.calls];
    this.calls += 1;
    if (step === undefined) throw new Error("scripted LLM ran out of steps");
    const reply = typeof step === "function" ? step(messages) : step;
    return { toolCalls: reply.toolCalls ?? [], ...(reply.content !== undefined ? { content: reply.content } : {}) };
  }
}
