import { describe, expect, it } from "vitest";
import { haversineM, projectOnPolyline } from "../src/domain/geo.js";
import { createMockProviders } from "../src/providers/mock.js";
import { POI_CATEGORIES } from "../src/providers/types.js";

const a = { lat: -6.5971, lng: 106.806 };
const b = { lat: -6.56, lng: 106.73 };
const mid = { lat: -6.58, lng: 106.77 };

describe("mock RouteProvider", () => {
  const { routes } = createMockProviders();

  it("is deterministic", async () => {
    expect(await routes.route([a, b], "driving-car")).toEqual(await routes.route([a, b], "driving-car"));
  });

  it("starts at the first and ends at the last waypoint", async () => {
    const r = await routes.route([a, mid, b], "driving-car");
    expect(r.geometry[0]).toEqual([a.lat, a.lng]);
    expect(r.geometry[r.geometry.length - 1]).toEqual([b.lat, b.lng]);
  });

  it("returns one leg per waypoint pair that sums to the total duration", async () => {
    const r = await routes.route([a, mid, b], "driving-car");
    expect(r.legDurationsS).toHaveLength(2);
    expect(r.legDurationsS.reduce((x, y) => x + y, 0)).toBeCloseTo(r.durationS, 6);
    expect(r.distanceM).toBeGreaterThan(haversineM(a, mid) + haversineM(mid, b));
  });

  it("is slower for cycling and walking than driving", async () => {
    const car = await routes.route([a, b], "driving-car");
    const bike = await routes.route([a, b], "cycling-regular");
    const foot = await routes.route([a, b], "foot-walking");
    expect(bike.durationS).toBeGreaterThan(car.durationS);
    expect(foot.durationS).toBeGreaterThan(bike.durationS);
  });

  it("includes steps with an arrival step at the destination", async () => {
    const r = await routes.route([a, b], "driving-car");
    expect(r.steps.length).toBeGreaterThanOrEqual(2);
    expect(r.steps[r.steps.length - 1]!.location).toEqual(b);
  });
});

describe("mock PlacesProvider", () => {
  const { routes, places } = createMockProviders();

  it("returns deterministic places within the corridor", async () => {
    const r = await routes.route([a, b], "driving-car");
    const opts = { corridorM: 400, max: 5 };
    const first = await places.alongRoute(r.geometry, "fuel", opts);
    expect(first).toEqual(await places.alongRoute(r.geometry, "fuel", opts));
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThanOrEqual(5);
    for (const p of first) {
      expect(p.category).toBe("fuel");
      expect(projectOnPolyline(p.location, r.geometry).distanceM).toBeLessThanOrEqual(400);
    }
    expect(new Set(first.map((p) => p.id)).size).toBe(first.length);
  });

  it("supports every category with distinct ids", async () => {
    const r = await routes.route([a, b], "driving-car");
    const all = (
      await Promise.all(POI_CATEGORIES.map((c) => places.alongRoute(r.geometry, c, { corridorM: 400, max: 3 })))
    ).flat();
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  });

  it("leaves some places without opening hours so the warning path is exercised", async () => {
    const r = await routes.route([a, b], "driving-car");
    const ps = await places.alongRoute(r.geometry, "restaurant", { corridorM: 400, max: 6 });
    expect(ps.some((p) => p.openingHours)).toBe(true);
    expect(ps.some((p) => !p.openingHours)).toBe(true);
  });
});

describe("mock GeocodeProvider", () => {
  const { geocode } = createMockProviders();

  it("is deterministic and returns up to 5 results near the bias point", async () => {
    const r1 = await geocode.search("kampus", a);
    expect(r1).toEqual(await geocode.search("kampus", a));
    expect(r1.length).toBeGreaterThan(0);
    expect(r1.length).toBeLessThanOrEqual(5);
    for (const p of r1) {
      expect(haversineM(p.location, a)).toBeLessThan(10_000);
      expect(p.name.toLowerCase()).toContain("kampus");
      expect(p.address).toBeTruthy();
    }
  });

  it("gives different locations for different queries", async () => {
    const x = await geocode.search("kampus", a);
    const y = await geocode.search("stasiun", a);
    expect(x[0]!.location).not.toEqual(y[0]!.location);
  });
});

describe("mock WeatherProvider", () => {
  it("is clear by default and can be forced to rain", async () => {
    const dry = await createMockProviders().weather.current(a);
    expect(dry.isRaining).toBe(false);
    const wet = await createMockProviders({ raining: true }).weather.current(a);
    expect(wet.isRaining).toBe(true);
    expect(wet.precipitationMm).toBeGreaterThan(0);
  });
});
