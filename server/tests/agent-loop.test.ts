import { describe, expect, it } from "vitest";
import { haversineM } from "../src/domain/geo.js";
import type { AuditEntry, PlanRequest } from "../src/domain/types.js";
import { runAgent } from "../src/agent/loop.js";
import { ScriptedLlm, call, type ScriptStep } from "../src/agent/scripted.js";
import type { LlmMessage } from "../src/agent/llm.js";
import { createSession } from "../src/tools/session.js";
import { createMockProviders } from "../src/providers/mock.js";

const req: PlanRequest = {
  origin: { lat: -6.5971, lng: 106.806 },
  destination: { name: "Kampus Contoh", location: { lat: -6.56, lng: 106.73 } },
  mode: "driving-car",
  detourBudgetMin: 20,
  intent: "isi bensin dulu",
  locale: "id",
};

/** Parse the JSON content of the most recent tool message with the given name. */
function lastTool(msgs: LlmMessage[], name: string): any {
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i]!;
    if (m.role === "tool" && m.name === name) return JSON.parse(m.content);
  }
  throw new Error(`no ${name} result`);
}

async function run(steps: ScriptStep[], overrides: Partial<PlanRequest> = {}, maxIterations = 8) {
  const audit: AuditEntry[] = [];
  const session = createSession("plan-1", { ...req, ...overrides });
  const llm = new ScriptedLlm(steps);
  const result = await runAgent({
    session,
    llm,
    providers: createMockProviders(),
    onAudit: (e) => audit.push(e),
    maxIterations,
    now: () => 1000,
  });
  return { result, audit, llm, session };
}

const printAudit = (audit: AuditEntry[]) =>
  console.log(audit.map((a) => `[${a.kind}${a.name ? `:${a.name}` : ""}${a.ok === false ? " x" : ""}] ${a.text}`).join("\n"));

describe("agent loop (scripted LLM)", () => {
  it("success: decomposes the task and stops at awaiting_approval", async () => {
    const { result, audit } = await run([
      call("get_base_route", {}),
      call("get_weather", {}),
      call("search_places_along_route", { category: "fuel", max_results: 3 }),
      (msgs) => {
        const found = lastTool(msgs, "search_places_along_route");
        return call("propose_plan", {
          stop_ids: [found.places[0].id],
          reasons: ["SPBU paling dekat jalur"],
          summary: "Isi bensin di SPBU searah jalan.",
        });
      },
    ]);
    printAudit(audit);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const plan = result.plan;
    expect(plan.id).toBe("plan-1");
    expect(plan.stops).toHaveLength(1);
    expect(plan.stops[0]!.place.category).toBe("fuel");
    expect(plan.stops[0]!.reason).toBe("SPBU paling dekat jalur");
    expect(plan.summary).toBe("Isi bensin di SPBU searah jalan.");
    expect(plan.delayS).toBeLessThanOrEqual(plan.detourBudgetS);
    const end = plan.route.geometry[plan.route.geometry.length - 1]!;
    expect(haversineM({ lat: end[0], lng: end[1] }, req.destination.location)).toBeLessThanOrEqual(200);
    expect(audit[0]).toMatchObject({ kind: "intent" });
    expect(audit.at(-1)).toMatchObject({ kind: "gate", ok: true });
    const kinds = new Set(audit.map((a) => a.kind));
    for (const k of ["intent", "tool_call", "tool_result", "guard", "gate"]) expect(kinds.has(k as never)).toBe(true);
  });

  it("OVER_BUDGET: guard rejects, LLM gets the reason and proposes a cheaper plan", async () => {
    const { result, audit } = await run(
      [
        call("search_places_along_route", { category: "restaurant", max_results: 3 }),
        call("search_places_along_route", { category: "fuel", max_results: 3 }),
        (msgs) =>
          call("propose_plan", { stop_ids: [findById(msgs, "restaurant")], summary: "Makan di restoran." }),
        (msgs) => {
          const rejection = lastTool(msgs, "propose_plan");
          expect(rejection.ok).toBe(false);
          expect(rejection.code).toBe("OVER_BUDGET");
          return call("propose_plan", { stop_ids: [findById(msgs, "fuel")], summary: "Isi bensin saja." });
        },
      ],
      { detourBudgetMin: 10 },
    );
    printAudit(audit);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.stops[0]!.place.category).toBe("fuel");
    const rejected = audit.find((a) => a.kind === "guard" && a.ok === false);
    expect(rejected?.text).toContain("OVER_BUDGET");
  });

  it("invented ID: guard rejects UNKNOWN_STOP, then an honest 0-stop plan is accepted", async () => {
    const { result, audit } = await run([
      call("get_base_route", {}),
      call("propose_plan", { stop_ids: ["warung-karangan-123"], summary: "Mampir warung." }),
      (msgs) => {
        expect(lastTool(msgs, "propose_plan").code).toBe("UNKNOWN_STOP");
        return call("propose_plan", { stop_ids: [], summary: "Tidak ada tempat yang cocok, langsung ke tujuan." });
      },
    ]);
    printAudit(audit);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.stops).toEqual([]);
    expect(audit.some((a) => a.kind === "guard" && a.ok === false && a.text.includes("UNKNOWN_STOP"))).toBe(true);
  });

  it("iteration limit: fails cleanly after maxIterations LLM turns", async () => {
    const steps = Array.from({ length: 20 }, () => call("get_weather", {}));
    const { result, audit, llm } = await run(steps, {}, 8);
    printAudit(audit);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/8/);
    expect(llm.calls).toBe(8);
    expect(audit.at(-1)).toMatchObject({ kind: "gate", ok: false });
  });

  it("0 stops: honest plan keeps the base route and zero delay", async () => {
    const { result } = await run([
      call("get_base_route", {}),
      call("propose_plan", { stop_ids: [], summary: "Langsung ke kampus, tidak ada singgahan yang muat." }),
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.stops).toEqual([]);
    expect(result.plan.delayS).toBe(0);
    expect(result.plan.route).toEqual(result.plan.baseRoute);
  });

  it("destination change attempts: no tool accepts a destination and extra args are ignored", async () => {
    const elsewhere = { lat: -6.2, lng: 106.8 };
    const { result, audit } = await run([
      call("set_destination", { location: elsewhere }),
      call("get_base_route", { destination: elsewhere }),
      call("propose_plan", { stop_ids: [], summary: "ok", destination: elsewhere }),
    ]);
    printAudit(audit);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.destination).toEqual(req.destination);
    const end = result.plan.route.geometry.at(-1)!;
    expect(haversineM({ lat: end[0], lng: end[1] }, req.destination.location)).toBeLessThanOrEqual(200);
    expect(audit.some((a) => a.kind === "tool_result" && a.ok === false && a.name === "set_destination")).toBe(true);
  });

  it("text-only replies are nudged back to tools and count as iterations", async () => {
    const { result, llm } = await run([
      { content: "Sepertinya kamu butuh bensin." },
      call("propose_plan", { stop_ids: [], summary: "Langsung saja." }),
    ]);
    expect(result.ok).toBe(true);
    expect(llm.calls).toBe(2);
  });

  it("invalid tool arguments are reported back instead of crashing", async () => {
    const { result, audit } = await run([
      call("search_places_along_route", { category: "casino" }),
      call("propose_plan", { stop_ids: [], summary: "Langsung." }),
    ]);
    expect(result.ok).toBe(true);
    expect(audit.some((a) => a.kind === "tool_result" && a.ok === false && a.name === "search_places_along_route")).toBe(true);
  });

  it("LLM transport errors fail the run with a readable message", async () => {
    const { result, audit } = await run([
      () => {
        throw new Error("network down");
      },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/model AI/i);
    expect(audit.at(-1)).toMatchObject({ kind: "gate", ok: false });
  });
});

/** Find the first candidate id of a category across all search results so far. */
function findById(msgs: LlmMessage[], category: string): string {
  for (const m of msgs) {
    if (m.role !== "tool" || m.name !== "search_places_along_route") continue;
    const body = JSON.parse(m.content);
    const hit = body.places?.find((p: { category: string }) => p.category === category);
    if (hit) return hit.id;
  }
  throw new Error(`no ${category} candidate`);
}
