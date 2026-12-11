import { describe, expect, it } from "vitest";
import type { AuditEntry, Plan } from "@/api/types";
import {
  computeBudgetMeter,
  extractSuggestedBudgetMin,
  formatCategoryLabel,
  formatDistance,
  formatMinutes,
} from "@/plan/format";

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "p1",
    mode: "driving-car",
    origin: { lat: -6.6, lng: 106.8 },
    destination: { name: "Kampus IPB Dramaga", location: { lat: -6.55, lng: 106.72 } },
    detourBudgetS: 20 * 60,
    baseRoute: {
      distanceM: 7400,
      durationS: 22 * 60,
      geometry: [
        [-6.6, 106.8],
        [-6.55, 106.72],
      ],
      steps: [],
      legDurationsS: [22 * 60],
      source: "mock",
    },
    route: {
      distanceM: 8050,
      durationS: 25 * 60,
      geometry: [
        [-6.6, 106.8],
        [-6.55, 106.72],
      ],
      steps: [],
      legDurationsS: [10 * 60, 15 * 60],
      source: "mock",
    },
    stops: [
      {
        place: {
          id: "s1",
          name: "Bubur Ayam Pak Contoh",
          category: "fast_food",
          location: { lat: -6.58, lng: 106.77 },
        },
        etaS: 8 * 60,
        dwellS: 12 * 60,
        reason: "Dekat jalur",
      },
      {
        place: {
          id: "s2",
          name: "SPBU Contoh 34.000",
          category: "fuel",
          location: { lat: -6.56, lng: 106.74 },
        },
        etaS: 24 * 60,
        dwellS: 5 * 60,
        reason: "Searah kiri jalan",
      },
    ],
    delayS: 20 * 60,
    extraDistanceM: 650,
    summary: "Mampir 2 tempat",
    warnings: [],
    ...overrides,
  };
}

describe("plan-format", () => {
  it("formats durations, distances, and OSM categories cleanly", () => {
    expect(formatMinutes(0)).toBe("0 mnt");
    expect(formatMinutes(20)).toBe("< 1 mnt");
    expect(formatMinutes(22 * 60)).toBe("22 mnt");
    expect(formatDistance(650)).toBe("650 m");
    expect(formatDistance(7400)).toBe("7,4 km");
    expect(formatCategoryLabel("fast_food")).toBe("Makanan Cepat Saji");
  });

  it("computes consistent Meteran Budget segments matching total delay", () => {
    const meter = computeBudgetMeter(makePlan());
    expect(meter.dwellMin).toBe(17);
    expect(meter.routeDeltaMin).toBe(3);
    expect(meter.delayMin).toBe(20);
    expect(meter.remainingMin).toBe(0);
    expect(meter.routeDeltaMin + meter.dwellMin + meter.remainingMin).toBe(meter.budgetMin);
    expect(meter.routePct + meter.dwellPct + meter.remainingPct).toBe(100);
  });

  it("extracts next multiple-of-5 budget suggestion from OVER_BUDGET guard entries", () => {
    const audit: AuditEntry[] = [
      {
        t: 1,
        kind: "guard",
        ok: false,
        text: "OVER_BUDGET: Tambahan 28 mnt (rute +3 mnt, singgah ~25 mnt) melebihi batas 10 mnt.",
      },
    ];
    expect(extractSuggestedBudgetMin(audit, 10)).toBe(30);
    expect(extractSuggestedBudgetMin(audit, 30)).toBeNull();
  });
});
