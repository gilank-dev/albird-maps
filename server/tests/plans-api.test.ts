import { describe, expect, it } from "vitest";
import { createApp, type AppDeps } from "../src/app.js";
import { createMockProviders } from "../src/providers/mock.js";
import { ScriptedLlm, call } from "../src/agent/scripted.js";
import { HeuristicLlm } from "../src/agent/heuristic.js";
import type { LlmClient, LlmMessage } from "../src/agent/llm.js";

const body = {
  origin: { lat: -6.5971, lng: 106.806 },
  destination: { name: "Kampus Contoh", location: { lat: -6.56, lng: 106.73 } },
  mode: "driving-car",
  detourBudgetMin: 20,
  intent: "isi bensin dan ambil uang di ATM",
};

const zeroStopLlm = () => new ScriptedLlm([call("propose_plan", { stop_ids: [], summary: "Langsung." })]);

function makeApp(over: Partial<AppDeps> = {}) {
  const lastUser: string[] = [];
  const app = createApp({
    mock: true,
    providers: createMockProviders(),
    createLlm: () => new HeuristicLlm(),
    ...over,
  });
  return { app, lastUser };
}

const post = (app: ReturnType<typeof createApp>, path: string, json?: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    ...(json === undefined ? {} : { body: JSON.stringify(json) }),
  });

async function waitFor(app: ReturnType<typeof createApp>, id: string, statuses: string[]) {
  for (let i = 0; i < 200; i++) {
    const res = await app.request(`/api/plans/${id}`);
    const j = (await res.json()) as any;
    if (statuses.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(`plan ${id} never reached ${statuses.join("/")}`);
}

describe("plans API", () => {
  it("POST returns 202 with an id, then GET shows planning -> awaiting_approval with audit", async () => {
    const { app } = makeApp();
    const res = await post(app, "/api/plans", body);
    expect(res.status).toBe(202);
    const { planId } = (await res.json()) as { planId: string };
    expect(planId).toMatch(/^[0-9a-f-]{36}$/);
    const j = await waitFor(app, planId, ["awaiting_approval", "failed"]);
    expect(j.status).toBe("awaiting_approval");
    expect(j.id).toBe(planId);
    expect(j.plan.destination).toEqual(body.destination);
    expect(j.plan.stops.length).toBeGreaterThan(0);
    expect(j.audit[0].kind).toBe("intent");
    expect(j.audit.at(-1)).toMatchObject({ kind: "gate", ok: true });
  });

  it("approve moves awaiting_approval -> approved and returns the plan; second approve is 409", async () => {
    const { app } = makeApp();
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as { planId: string };
    await waitFor(app, planId, ["awaiting_approval"]);
    const a1 = await post(app, `/api/plans/${planId}/approve`);
    expect(a1.status).toBe(200);
    const j1 = (await a1.json()) as any;
    expect(j1.status).toBe("approved");
    expect(j1.plan.id).toBe(planId);
    const a2 = await post(app, `/api/plans/${planId}/approve`);
    expect(a2.status).toBe(409);
    const g = (await (await app.request(`/api/plans/${planId}`)).json()) as any;
    expect(g.audit.at(-1)).toMatchObject({ kind: "gate", ok: true });
    expect(g.audit.at(-1).text).toMatch(/disetujui/i);
  });

  it("approve while still planning is 409 and does not change status", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const slow: LlmClient = {
      async complete() {
        await gate;
        return call("propose_plan", { stop_ids: [], summary: "Langsung." });
      },
    };
    const { app } = makeApp({ createLlm: () => slow });
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as { planId: string };
    const res = await post(app, `/api/plans/${planId}/approve`);
    expect(res.status).toBe(409);
    expect(((await (await app.request(`/api/plans/${planId}`)).json()) as any).status).toBe("planning");
    release();
    await waitFor(app, planId, ["awaiting_approval"]);
  });

  it("reject records feedback and status rejected; approve after reject is 409", async () => {
    const { app } = makeApp({ createLlm: zeroStopLlm });
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as { planId: string };
    await waitFor(app, planId, ["awaiting_approval"]);
    const r = await post(app, `/api/plans/${planId}/reject`, { feedback: "ganti kafe dengan minimarket" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ id: planId, status: "rejected" });
    const g = (await (await app.request(`/api/plans/${planId}`)).json()) as any;
    expect(g.audit.at(-1).text).toContain("ganti kafe dengan minimarket");
    expect((await post(app, `/api/plans/${planId}/approve`)).status).toBe(409);
  });

  it("revisionNote is passed to the agent as user feedback", async () => {
    const seen: string[] = [];
    const spy: LlmClient = {
      async complete(msgs: LlmMessage[]) {
        seen.push(msgs.map((m) => ("content" in m ? m.content ?? "" : "")).join("\n"));
        return call("propose_plan", { stop_ids: [], summary: "Langsung." });
      },
    };
    const { app } = makeApp({ createLlm: () => spy });
    const { planId } = (await (await post(app, "/api/plans", { ...body, revisionNote: "minimarket saja" })).json()) as any;
    await waitFor(app, planId, ["awaiting_approval"]);
    expect(seen[0]).toContain("minimarket saja");
  });

  it("reroute keeps the locked destination of the approved plan, ignoring any body destination", async () => {
    const { app } = makeApp({ createLlm: zeroStopLlm });
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as any;
    await waitFor(app, planId, ["awaiting_approval"]);
    await post(app, `/api/plans/${planId}/approve`);
    const here = { lat: -6.585, lng: 106.79 };
    const res = await post(app, "/api/plans", {
      origin: here,
      rerouteFromPlanId: planId,
      destination: { name: "Tempat Lain", location: { lat: -6.2, lng: 106.8 } },
    });
    expect(res.status).toBe(202);
    const { planId: newId } = (await res.json()) as any;
    expect(newId).not.toBe(planId);
    const j = await waitFor(app, newId, ["awaiting_approval"]);
    expect(j.plan.destination).toEqual(body.destination);
    expect(j.plan.origin).toEqual(here);
    expect(j.plan.mode).toBe(body.mode);
  });

  it("reroute from an unknown plan is 404 and from a non-approved plan is 409", async () => {
    const { app } = makeApp({ createLlm: zeroStopLlm });
    expect((await post(app, "/api/plans", { origin: body.origin, rerouteFromPlanId: "nope" })).status).toBe(404);
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as any;
    await waitFor(app, planId, ["awaiting_approval"]);
    expect((await post(app, "/api/plans", { origin: body.origin, rerouteFromPlanId: planId }, { "x-forwarded-for": "9.9.9.9" })).status).toBe(409);
  });

  it("allows only one running plan per client", async () => {
    const never: LlmClient = { complete: () => new Promise(() => {}) };
    const { app } = makeApp({ createLlm: () => never });
    const h = { "x-forwarded-for": "1.2.3.4" };
    const first = await post(app, "/api/plans", body, h);
    expect(first.status).toBe(202);
    const second = await post(app, "/api/plans", body, h);
    expect(second.status).toBe(429);
    expect(await second.json()).toMatchObject({ error: "plan_in_progress" });
    // a different client is unaffected
    expect((await post(app, "/api/plans", body, { "x-forwarded-for": "5.6.7.8" })).status).toBe(202);
  });

  it("uses the right-most X-Forwarded-For entry (the one our proxy appended)", async () => {
    const never: LlmClient = { complete: () => new Promise(() => {}) };
    const { app } = makeApp({ createLlm: () => never });
    expect((await post(app, "/api/plans", body, { "x-forwarded-for": "6.6.6.6, 1.1.1.1" })).status).toBe(202);
    // spoofing a different left-most value does not create a new client
    expect((await post(app, "/api/plans", body, { "x-forwarded-for": "7.7.7.7, 1.1.1.1" })).status).toBe(429);
  });

  it("rate-limits plan creation per client", async () => {
    const { app } = makeApp({ createLlm: zeroStopLlm, rateLimit: { plansPerWindow: 2, windowMs: 60_000 } });
    const h = { "x-forwarded-for": "2.2.2.2" };
    for (let i = 0; i < 2; i++) {
      const { planId } = (await (await post(app, "/api/plans", body, h)).json()) as any;
      await waitFor(app, planId, ["awaiting_approval"]);
    }
    const res = await post(app, "/api/plans", body, h);
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: "rate_limited" });
  });

  it("cancel stops a running plan", async () => {
    const never: LlmClient = { complete: (_m, _t, signal) => new Promise((_r, rej) => signal?.addEventListener("abort", () => rej(new Error("aborted")))) };
    const { app } = makeApp({ createLlm: () => never });
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as any;
    const res = await post(app, `/api/plans/${planId}/cancel`);
    expect(res.status).toBe(200);
    const j = await waitFor(app, planId, ["failed"]);
    expect(j.error).toMatch(/dibatalkan/i);
    // the client can start a new plan afterwards
    expect((await post(app, "/api/plans", body)).status).toBe(202);
  });

  it("times out a slow agent and reports failed", async () => {
    const never: LlmClient = { complete: (_m, _t, signal) => new Promise((_r, rej) => signal?.addEventListener("abort", () => rej(new Error("aborted")))) };
    const { app } = makeApp({ createLlm: () => never, planTimeoutMs: 30 });
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as any;
    const j = await waitFor(app, planId, ["failed"]);
    expect(j.error).toMatch(/waktu/i);
  });

  it("GET unknown plan is 404", async () => {
    const { app } = makeApp();
    expect((await app.request("/api/plans/does-not-exist")).status).toBe(404);
    expect((await post(app, "/api/plans/does-not-exist/approve")).status).toBe(404);
  });

  it.each([
    ["no body", undefined],
    ["bad json", "{"],
    ["budget 0", { ...body, detourBudgetMin: 0 }],
    ["budget 61", { ...body, detourBudgetMin: 61 }],
    ["bad mode", { ...body, mode: "motorcycle" }],
    ["empty intent", { ...body, intent: "  " }],
    ["long intent", { ...body, intent: "x".repeat(501) }],
    ["bad origin", { ...body, origin: { lat: 200, lng: 0 } }],
    ["no destination", { ...body, destination: undefined }],
  ])("rejects %s with 400", async (_l, payload) => {
    const { app } = makeApp();
    const res =
      typeof payload === "string"
        ? await app.request("/api/plans", { method: "POST", headers: { "content-type": "application/json" }, body: payload })
        : await post(app, "/api/plans", payload);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "invalid_request" });
  });

  it("health reports which LLM is configured", async () => {
    const { app } = makeApp({ llmLabel: "heuristic" });
    expect(await (await app.request("/api/health")).json()).toEqual({ ok: true, mock: true, llm: "heuristic" });
  });
});

describe("HeuristicLlm (dev-only planner)", () => {
  it("plans fuel + atm within budget end to end", async () => {
    const { app } = makeApp();
    const { planId } = (await (await post(app, "/api/plans", body)).json()) as any;
    const j = await waitFor(app, planId, ["awaiting_approval", "failed"]);
    expect(j.status).toBe("awaiting_approval");
    const cats = j.plan.stops.map((s: any) => s.place.category).sort();
    expect(cats).toEqual(["atm", "fuel"]);
  });

  it("drops the longest stop after OVER_BUDGET and still succeeds", async () => {
    const { app } = makeApp();
    const { planId } = (await (await post(app, "/api/plans", { ...body, intent: "makan siang lalu isi bensin", detourBudgetMin: 10 })).json()) as any;
    const j = await waitFor(app, planId, ["awaiting_approval", "failed"]);
    expect(j.status).toBe("awaiting_approval");
    expect(j.plan.stops.map((s: any) => s.place.category)).toEqual(["fuel"]);
    expect(j.audit.some((a: any) => a.kind === "guard" && a.ok === false && a.text.includes("OVER_BUDGET"))).toBe(true);
  });
});
