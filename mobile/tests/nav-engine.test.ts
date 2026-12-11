import { describe, expect, it } from "vitest";
import type { Plan } from "@/api/types";
import {
  computeNavSnapshot,
  evaluateOffRoute,
  getCurrentStep,
  INITIAL_OFF_ROUTE_STATE,
} from "@/nav/engine";
import {
  bearingDeg,
  haversineM,
  interpolateAlongPolyline,
  offsetPerpendicularM,
  polylineLengthM,
  projectOnPolyline,
  splitPolylineAtDistance,
} from "@/nav/geo";

function makePlan(): Plan {
  return {
    id: "nav-1",
    mode: "driving-car",
    origin: { lat: 0, lng: 0 },
    destination: { name: "IPB Dramaga", location: { lat: 0, lng: 0.02 } },
    detourBudgetS: 1200,
    baseRoute: {
      distanceM: 2220,
      durationS: 220,
      geometry: [
        [0, 0],
        [0, 0.02],
      ],
      steps: [],
      legDurationsS: [220],
      source: "mock",
    },
    route: {
      distanceM: 2224,
      durationS: 300,
      geometry: [
        [0, 0],
        [0, 0.01],
        [0, 0.02],
      ],
      steps: [
        { instruction: "Berangkat lurus di Jl. Pajajaran", distanceM: 1112, durationS: 150, name: "Jl. Pajajaran", location: { lat: 0, lng: 0 } },
        { instruction: "Belok kanan ke Jl. Raya Dramaga", distanceM: 1112, durationS: 150, name: "Jl. Raya Dramaga", location: { lat: 0, lng: 0.01 } },
        { instruction: "Tiba di tujuan", distanceM: 0, durationS: 0, location: { lat: 0, lng: 0.02 } },
      ],
      legDurationsS: [150, 150],
      source: "osrm",
    },
    stops: [
      {
        place: {
          id: "stop-1",
          name: "SPBU Pertamina 34",
          category: "fuel",
          location: { lat: 0, lng: 0.01 },
        },
        etaS: 150,
        dwellS: 300,
        reason: "Searah",
      },
    ],
    delayS: 380,
    extraDistanceM: 4,
    summary: "Isi bensin di SPBU",
    warnings: [],
  };
}

describe("navigation geo utilities", () => {
  it("computes bearing and polyline length", () => {
    const eastBearing = bearingDeg({ lat: 0, lng: 0 }, { lat: 0, lng: 0.01 });
    expect(eastBearing).toBeCloseTo(90, 1);

    const len = polylineLengthM([
      [0, 0],
      [0, 0.01],
      [0, 0.02],
    ]);
    expect(len).toBeGreaterThan(2200);
    expect(len).toBeLessThan(2250);
  });

  it("interpolates and splits polyline cleanly", () => {
    const line: [number, number][] = [
      [0, 0],
      [0, 0.01],
      [0, 0.02],
    ];
    const total = polylineLengthM(line);
    const mid = interpolateAlongPolyline(line, total / 2);
    expect(mid.location.lat).toBeCloseTo(0, 6);
    expect(mid.location.lng).toBeCloseTo(0.01, 4);
    expect(mid.bearing).toBeCloseTo(90, 1);

    const end = interpolateAlongPolyline(line, total * 2);
    expect(end.clampedAlongM).toBeCloseTo(total, 3);
    expect(end.location.lng).toBeCloseTo(0.02, 5);

    const split = splitPolylineAtDistance(line, total / 2);
    expect(split.completed.length).toBeGreaterThanOrEqual(2);
    expect(split.remaining.length).toBeGreaterThanOrEqual(2);
  });

  it("shifts off-route perpendicularly for simulation", () => {
    const p = offsetPerpendicularM({ lat: -6.59, lng: 106.8 }, 90, 125);
    expect(haversineM({ lat: -6.59, lng: 106.8 }, p)).toBeCloseTo(125, 0);
  });
});

describe("navigation engine", () => {
  it("tracks turn-by-turn steps, visited stops within 50m, and arrival within 50m", () => {
    const plan = makePlan();
    const s1 = getCurrentStep(plan.route, 200);
    expect(s1.step.instruction).toContain("Jl. Pajajaran");
    expect(s1.distanceToTurnM).toBeCloseTo(912, 0);

    const s2 = getCurrentStep(plan.route, 1500);
    expect(s2.step.instruction).toContain("Belok kanan");

    const snapAtStop = computeNavSnapshot(plan, { lat: 0, lng: 0.0101 }, [], 0);
    expect(snapAtStop.visitedStopIds).toEqual(["stop-1"]);
    expect(snapAtStop.hasArrived).toBe(false);
    expect(snapAtStop.progressRatio).toBeCloseTo(0.5, 1);

    const snapArrived = computeNavSnapshot(plan, { lat: 0, lng: 0.0199 }, ["stop-1"], 0);
    expect(snapArrived.hasArrived).toBe(true);
    expect(snapArrived.remainingDistanceM).toBeLessThan(30);
  });

  it("enforces Audit Finding #11 off-route accuracy filter & 3-reading hysteresis", () => {
    let state = INITIAL_OFF_ROUTE_STATE;

    // 1. Poor GPS accuracy (> 50m) is ignored even if distance > 60m
    state = evaluateOffRoute(state, { distanceFromRouteM: 95, accuracyM: 65 });
    expect(state.isOffRoute).toBe(false);
    expect(state.consecutiveCount).toBe(0);

    // 2. Two consecutive > 60m do not trigger yet
    state = evaluateOffRoute(state, { distanceFromRouteM: 75, accuracyM: 12 });
    state = evaluateOffRoute(state, { distanceFromRouteM: 82, accuracyM: 12 });
    expect(state.isOffRoute).toBe(false);
    expect(state.consecutiveCount).toBe(2);

    // 3. Third consecutive > 60m triggers off-route
    state = evaluateOffRoute(state, { distanceFromRouteM: 88, accuracyM: 10 });
    expect(state.isOffRoute).toBe(true);
    expect(state.lastOffRouteM).toBe(88);

    // 4. Stays off-route in 40..60m hysteresis band
    state = evaluateOffRoute(state, { distanceFromRouteM: 48, accuracyM: 10 });
    expect(state.isOffRoute).toBe(true);

    // 5. Clears when back < 40m
    state = evaluateOffRoute(state, { distanceFromRouteM: 25, accuracyM: 10 });
    expect(state.isOffRoute).toBe(false);
    expect(state.consecutiveCount).toBe(0);
  });

  it("computes perpendicular projection distance accurately", () => {
    const proj = projectOnPolyline({ lat: 0.001, lng: 0.01 }, [[0, 0], [0, 0.02]]);
    expect(proj.distanceM).toBeCloseTo(111.3, 0);
  });
});
