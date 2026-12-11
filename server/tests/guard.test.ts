import { describe, expect, it } from "vitest";
import { haversineM } from "../src/domain/geo.js";
import { validatePlan, type GuardContext } from "../src/domain/guard.js";
import { dwellSeconds } from "../src/domain/dwell.js";
import type { RouteProvider } from "../src/providers/types.js";
import type { LatLng, Place, RouteSummary } from "../src/domain/types.js";

const SPEED_MS = 10; // fake provider drives 10 m/s along straight lines

/** Fake router: straight lines between waypoints, one leg per pair. */
function straightRouter(opts: { endOverride?: LatLng } = {}): RouteProvider & { calls: LatLng[][] } {
  const calls: LatLng[][] = [];
  return {
    calls,
    async route(waypoints) {
      calls.push(waypoints);
      const pts = [...waypoints];
      if (opts.endOverride) pts[pts.length - 1] = opts.endOverride;
      const legs: number[] = [];
      let dist = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const d = haversineM(pts[i]!, pts[i + 1]!);
        dist += d;
        legs.push(d / SPEED_MS);
      }
      return {
        distanceM: dist,
        durationS: dist / SPEED_MS,
        geometry: pts.map((p) => [p.lat, p.lng] as [number, number]),
        steps: [],
        legDurationsS: legs,
        source: "mock",
      };
    },
  };
}

const origin: LatLng = { lat: 0, lng: 0 };
const dest: LatLng = { lat: 0, lng: 0.1 }; // ~11.1 km east, ~1113 s at 10 m/s

function place(id: string, lng: number, category: string, latOffset = 0.0005, openingHours?: string): Place {
  return {
    id,
    name: `Tempat ${id}`,
    category,
    location: { lat: latOffset, lng },
    ...(openingHours ? { openingHours } : {}),
  };
}

async function ctxWith(places: Place[], budgetMin = 20): Promise<GuardContext> {
  const base = await straightRouter().route([origin, dest], "driving-car");
  return {
    origin,
    destination: { name: "Kampus", location: dest },
    mode: "driving-car",
    detourBudgetS: budgetMin * 60,
    baseRoute: base,
    candidates: new Map(places.map((p) => [p.id, p])),
  };
}

describe("dwellSeconds", () => {
  it("uses the category table", () => {
    expect(dwellSeconds("restaurant")).toBe(25 * 60);
    expect(dwellSeconds("cafe")).toBe(15 * 60);
    expect(dwellSeconds("fast_food")).toBe(12 * 60);
    expect(dwellSeconds("fuel")).toBe(5 * 60);
    expect(dwellSeconds("atm")).toBe(3 * 60);
    expect(dwellSeconds("pharmacy")).toBe(6 * 60);
    expect(dwellSeconds("convenience")).toBe(6 * 60);
    expect(dwellSeconds("charging_station")).toBe(30 * 60);
    expect(dwellSeconds("toilets")).toBe(5 * 60);
  });

  it("falls back to 10 minutes for unknown categories", () => {
    expect(dwellSeconds("something_else")).toBe(10 * 60);
  });
});

describe("validatePlan", () => {
  it("accepts a valid plan and recomputes delay from the provider", async () => {
    const ctx = await ctxWith([place("fuel1", 0.05, "fuel", 0.0005, "24/7")]);
    const router = straightRouter();
    const r = await validatePlan(ctx, ["fuel1"], router);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(router.calls[0]).toHaveLength(3);
    const routeDelta = r.route.durationS - ctx.baseRoute.durationS;
    expect(r.delayS).toBeCloseTo(routeDelta + 300, 6);
    expect(r.stops).toHaveLength(1);
    expect(r.stops[0]!.dwellS).toBe(300);
    expect(r.stops[0]!.etaS).toBeCloseTo(r.route.legDurationsS[0]!, 6);
    expect(r.extraDistanceM).toBeCloseTo(r.route.distanceM - ctx.baseRoute.distanceM, 6);
    expect(r.warnings).toEqual([]);
  });

  it("orders stops by position along the base route regardless of input order", async () => {
    const ctx = await ctxWith([place("late", 0.08, "atm"), place("early", 0.02, "fuel")]);
    const r = await validatePlan(ctx, ["late", "early"], straightRouter());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stops.map((s) => s.place.id)).toEqual(["early", "late"]);
    // second ETA includes first leg + first dwell + second leg
    const [l0, l1] = r.route.legDurationsS;
    expect(r.stops[1]!.etaS).toBeCloseTo(l0! + 300 + l1!, 6);
  });

  it("accepts zero stops with zero delay", async () => {
    const ctx = await ctxWith([]);
    const r = await validatePlan(ctx, [], straightRouter());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stops).toEqual([]);
    expect(r.delayS).toBe(0);
    expect(r.route).toBe(ctx.baseRoute);
  });

  it("warns when opening hours are missing", async () => {
    const ctx = await ctxWith([place("p1", 0.05, "pharmacy")]);
    const r = await validatePlan(ctx, ["p1"], straightRouter());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.warnings).toEqual(["Tempat p1: jam buka belum terverifikasi"]);
  });

  it("rejects TOO_MANY_STOPS", async () => {
    const ps = ["a", "b", "c", "d"].map((id, i) => place(id, 0.02 * (i + 1), "atm"));
    const r = await validatePlan(await ctxWith(ps), ["a", "b", "c", "d"], straightRouter());
    expect(r).toMatchObject({ ok: false, code: "TOO_MANY_STOPS" });
  });

  it("rejects DUPLICATE_STOP", async () => {
    const r = await validatePlan(await ctxWith([place("a", 0.05, "atm")]), ["a", "a"], straightRouter());
    expect(r).toMatchObject({ ok: false, code: "DUPLICATE_STOP" });
  });

  it("rejects UNKNOWN_STOP without calling the router", async () => {
    const router = straightRouter();
    const r = await validatePlan(await ctxWith([place("a", 0.05, "atm")]), ["a", "invented"], router);
    expect(r).toMatchObject({ ok: false, code: "UNKNOWN_STOP" });
    if (r.ok) return;
    expect(r.message).toContain("invented");
    expect(router.calls).toHaveLength(0);
  });

  it("rejects DESTINATION_MISMATCH when the route ends > 200 m from the locked destination", async () => {
    const ctx = await ctxWith([place("a", 0.05, "atm")]);
    const drifted = { lat: 0.003, lng: 0.1 }; // ~334 m north of destination
    const r = await validatePlan(ctx, ["a"], straightRouter({ endOverride: drifted }));
    expect(r).toMatchObject({ ok: false, code: "DESTINATION_MISMATCH" });
  });

  it("accepts a route ending within 200 m of the destination", async () => {
    const ctx = await ctxWith([place("a", 0.05, "atm")]);
    const near = { lat: 0.001, lng: 0.1 }; // ~111 m
    const r = await validatePlan(ctx, ["a"], straightRouter({ endOverride: near }));
    expect(r.ok).toBe(true);
  });

  it("rejects OVER_BUDGET and reports the actual numbers", async () => {
    // restaurant dwell alone (25 min) exceeds a 10 min budget
    const ctx = await ctxWith([place("r1", 0.05, "restaurant")], 10);
    const r = await validatePlan(ctx, ["r1"], straightRouter());
    expect(r).toMatchObject({ ok: false, code: "OVER_BUDGET" });
    if (r.ok) return;
    expect(r.details?.budgetS).toBe(600);
    expect(r.details?.delayS).toBeGreaterThanOrEqual(1500);
    expect(r.details?.delayS).toBe(r.details!.routeDeltaS! + 1500);
    expect(r.details?.dwellS).toBe(1500);
    expect(r.message).toMatch(/melebihi/);
  });

  it("rejects ROUTE_TOO_LONG when the new route is more than 2x the base duration", async () => {
    // a stop 15 km north makes the route far longer than 2x base (60 min budget so budget is not the cause)
    const ctx = await ctxWith([place("far", 0.05, "atm", 0.135)], 60);
    const r = await validatePlan(ctx, ["far"], straightRouter());
    expect(r).toMatchObject({ ok: false, code: "ROUTE_TOO_LONG" });
  });

  it("never trusts the base route endpoint either (0 stops + drifted base)", async () => {
    const ctx = await ctxWith([]);
    ctx.baseRoute = { ...ctx.baseRoute, geometry: [[0, 0], [0.01, 0.1]] as [number, number][] };
    const r = await validatePlan(ctx, [], straightRouter());
    expect(r).toMatchObject({ ok: false, code: "DESTINATION_MISMATCH" });
  });

  it("falls back to proportional ETAs when the provider omits leg durations", async () => {
    const ctx = await ctxWith([place("a", 0.05, "atm", 0)]);
    const base = straightRouter();
    const noLegs: RouteProvider = {
      async route(w, m) {
        const r: RouteSummary = await base.route(w, m);
        return { ...r, legDurationsS: [] };
      },
    };
    const r = await validatePlan(ctx, ["a"], noLegs);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.stops[0]!.etaS).toBeGreaterThan(r.route.durationS * 0.45);
    expect(r.stops[0]!.etaS).toBeLessThan(r.route.durationS * 0.55);
  });
});
