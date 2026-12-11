import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { HeuristicLlm } from "../src/agent/heuristic.js";
import { call, ScriptedLlm } from "../src/agent/scripted.js";
import type { LlmClient } from "../src/agent/llm.js";
import { createApp } from "../src/app.js";
import { validatePlan, type GuardContext } from "../src/domain/guard.js";
import type { LatLng, Place, RouteSource, RouteSummary } from "../src/domain/types.js";
import { createMockProviders } from "../src/providers/mock.js";
import type { RouteProvider } from "../src/providers/types.js";
import { PlanStore } from "../src/store/plans.js";

const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true });
  }
});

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

const sampleBody = {
  origin: { lat: -6.5971, lng: 106.806 },
  destination: { name: "Kampus IPB", location: { lat: -6.56, lng: 106.73 } },
  mode: "driving-car" as const,
  detourBudgetMin: 20,
  intent: "isi bensin dan atm",
};

function makeRoute(source: RouteSource, end: LatLng = { lat: 0, lng: 0.1 }): RouteSummary {
  return {
    distanceM: 11_000,
    durationS: 1_100,
    geometry: [
      [0, 0],
      [end.lat, end.lng],
    ],
    steps: [],
    legDurationsS: [1_100],
    source,
  };
}

describe("Task 5b server hardening", () => {
  it("allows two devices behind the same IP to plan concurrently via X-Device-Id", async () => {
    const never: LlmClient = { complete: () => new Promise(() => {}) };
    const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => never });
    const sharedIp = { "x-forwarded-for": "10.20.30.40" };

    const devA = "11111111-1111-4111-8111-111111111111";
    const devB = "22222222-2222-4222-8222-222222222222";

    expect((await post(app, "/api/plans", sampleBody, { ...sharedIp, "x-device-id": devA })).status).toBe(202);
    expect((await post(app, "/api/plans", sampleBody, { ...sharedIp, "x-device-id": devA })).status).toBe(429);
    expect((await post(app, "/api/plans", sampleBody, { ...sharedIp, "x-device-id": devB })).status).toBe(202);
  });

  it("rejects spoofed X-Forwarded-For under TRUSTED_PROXY_HOPS", async () => {
    const never: LlmClient = { complete: () => new Promise(() => {}) };
    const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => never, trustedProxyHops: 2 });

    // Proxy adds 2 entries from the right -> trusted client is index length - 2 = "8.8.8.8"
    expect((await post(app, "/api/plans", sampleBody, { "x-forwarded-for": "1.1.1.1, 8.8.8.8, 10.0.0.1" })).status).toBe(202);
    expect((await post(app, "/api/plans", sampleBody, { "x-forwarded-for": "9.9.9.9, 8.8.8.8, 10.0.0.1" })).status).toBe(429);
  });

  it("rejects ROUTE_SOURCE_MISMATCH when base and detour routes have different sources", async () => {
    const stop: Place = { id: "s1", name: "Tempat S1", category: "atm", location: { lat: 0, lng: 0.05 } };
    const ctx: GuardContext = {
      origin: { lat: 0, lng: 0 },
      destination: { name: "Tujuan", location: { lat: 0, lng: 0.1 } },
      mode: "driving-car",
      detourBudgetS: 1200,
      baseRoute: makeRoute("ors"),
      candidates: new Map([[stop.id, stop]]),
    };
    const fallbackRouter: RouteProvider = {
      async route() {
        return makeRoute("fallback");
      },
    };
    const res = await validatePlan(ctx, ["s1"], fallbackRouter);
    expect(res).toMatchObject({ ok: false, code: "ROUTE_SOURCE_MISMATCH" });
  });

  it("adds automatic warning when route uses fallback source", async () => {
    const ctx: GuardContext = {
      origin: { lat: 0, lng: 0 },
      destination: { name: "Tujuan", location: { lat: 0, lng: 0.1 } },
      mode: "driving-car",
      detourBudgetS: 1200,
      baseRoute: makeRoute("fallback"),
      candidates: new Map(),
    };
    const res = await validatePlan(ctx, [], { route: async () => makeRoute("fallback") });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.warnings.some((w) => /garis lurus cadangan/i.test(w))).toBe(true);
  });

  it("includes suggestedBudgetMin rounded up to nearest 5 min (<= 60) on OVER_BUDGET", async () => {
    const rest: Place = { id: "r1", name: "Resto", category: "restaurant", location: { lat: 0, lng: 0.05 } };
    const ctx: GuardContext = {
      origin: { lat: 0, lng: 0 },
      destination: { name: "Tujuan", location: { lat: 0, lng: 0.1 } },
      mode: "driving-car",
      detourBudgetS: 600,
      baseRoute: makeRoute("mock"),
      candidates: new Map([[rest.id, rest]]),
    };
    const res = await validatePlan(ctx, ["r1"], { route: async () => ({ ...makeRoute("mock"), durationS: 1160 }) });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("OVER_BUDGET");
    expect(res.details?.suggestedBudgetMin).toBe(30);
  });

  it("enforces reroute remaining stops, remaining budget, search lock, and superseded state", async () => {
    const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => new HeuristicLlm() });
    const { planId } = (await (await post(app, "/api/plans", sampleBody)).json()) as { planId: string };
    const initial = await waitFor(app, planId, ["awaiting_approval"]);
    expect(initial.plan.stops.length).toBe(2);
    await post(app, `/api/plans/${planId}/approve`);

    const visited = [initial.plan.stops[0].place.id];
    const remaining = initial.plan.stops[1].place.id;

    // Reroute with generous remaining budget -> only unvisited stop remains, search disabled
    const rr1 = await post(app, "/api/plans", {
      origin: { lat: -6.585, lng: 106.79 },
      rerouteFromPlanId: planId,
      visitedStopIds: visited,
      elapsedS: 120,
    });
    expect(rr1.status).toBe(202);
    const { planId: rerouteId } = (await rr1.json()) as { planId: string };
    const pol1 = await waitFor(app, rerouteId, ["awaiting_approval"]);
    expect(pol1.rerouteOf).toBe(planId);
    expect(pol1.plan.rerouteOf).toBe(planId);
    expect(pol1.plan.stops.map((s: any) => s.place.id)).toEqual([remaining]);

    // Approving reroute supersedes original approved plan
    const appRes = await post(app, `/api/plans/${rerouteId}/approve`);
    expect(appRes.status).toBe(200);
    const origAfter = (await (await app.request(`/api/plans/${planId}`)).json()) as any;
    expect(origAfter.status).toBe("superseded");

    // Exhausted budget -> 0 stops with "Sudah melewati batas tiba awal" warning
    const rr2 = await post(app, "/api/plans", {
      origin: { lat: -6.585, lng: 106.79 },
      rerouteFromPlanId: rerouteId,
      visitedStopIds: [],
      elapsedS: 10_000,
    });
    const { planId: exhaustedId } = (await rr2.json()) as { planId: string };
    const pol2 = await waitFor(app, exhaustedId, ["awaiting_approval"]);
    expect(pol2.plan.stops).toEqual([]);
    expect(pol2.plan.detourBudgetS).toBe(0);
    expect(pol2.plan.warnings).toContain("Sudah melewati batas tiba awal");
  });

  it("supports ?since=N incremental audit polling and auditTotal", async () => {
    const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => new HeuristicLlm() });
    const { planId } = (await (await post(app, "/api/plans", sampleBody)).json()) as { planId: string };
    const full = await waitFor(app, planId, ["awaiting_approval"]);
    const total = full.auditTotal as number;
    expect(total).toBe(full.audit.length);

    const delta = (await (await app.request(`/api/plans/${planId}?since=${total - 1}`)).json()) as any;
    expect(delta.audit).toHaveLength(1);
    expect(delta.audit[0]).toEqual(full.audit[total - 1]);
    expect(delta.auditTotal).toBe(total);
  });

  it("persists approved plans to atomic JSON snapshot and fails in-flight planning on restart", () => {
    const dir = mkdtempSync(join(tmpdir(), "albird-store-"));
    tempDirs.push(dir);
    const store1 = new PlanStore(60_000, Date.now, { dataDir: dir, snapshotDebounceMs: 10 });
    store1.create({
      id: "approved-1",
      clientId: "c1",
      status: "approved",
      request: sampleBody,
      audit: [],
      controller: new AbortController(),
    });
    store1.create({
      id: "planning-1",
      clientId: "c2",
      status: "planning",
      request: sampleBody,
      audit: [],
      controller: new AbortController(),
    });
    store1.flushSnapshot();

    const store2 = new PlanStore(60_000, Date.now, { dataDir: dir });
    expect(store2.get("approved-1")?.status).toBe("approved");
    const restartedPlanning = store2.get("planning-1");
    expect(restartedPlanning?.status).toBe("failed");
    expect(restartedPlanning?.error).toContain("Server dimulai ulang");
  });

  it("refuses search_places_along_route during a reroute session", async () => {
    const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => new HeuristicLlm() });
    const { planId } = (await (await post(app, "/api/plans", sampleBody)).json()) as { planId: string };
    await waitFor(app, planId, ["awaiting_approval"]);
    await post(app, `/api/plans/${planId}/approve`);

    const searchDuringReroute = new ScriptedLlm([
      call("search_places_along_route", { category: "cafe" }),
      call("propose_plan", { stop_ids: [], summary: "Langsung." }),
    ]);
    // Verify via a second app sharing the same store
    const sharedStore = new PlanStore();
    const app2 = createApp({
      mock: true,
      providers: createMockProviders(),
      store: sharedStore,
      createLlm: () => new ScriptedLlm([call("propose_plan", { stop_ids: [], summary: "Awal." })]),
    });
    const { planId: p2 } = (await (await post(app2, "/api/plans", sampleBody)).json()) as { planId: string };
    await waitFor(app2, p2, ["awaiting_approval"]);
    await post(app2, `/api/plans/${p2}/approve`);

    const app3 = createApp({
      mock: true,
      providers: createMockProviders(),
      store: sharedStore,
      createLlm: () => searchDuringReroute,
    });
    const { planId: p3 } = (await (await post(app3, "/api/plans", { origin: sampleBody.origin, rerouteFromPlanId: p2 })).json()) as { planId: string };
    const res3 = await waitFor(app3, p3, ["awaiting_approval"]);
    expect(res3.audit.some((a: any) => a.kind === "tool_result" && a.ok === false && a.text.includes("dinonaktifkan"))).toBe(true);
  });
});
