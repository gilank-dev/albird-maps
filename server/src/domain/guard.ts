import type { RouteProvider } from "../providers/types.js";
import { dwellSeconds } from "./dwell.js";
import { haversineM, projectOnPolyline } from "./geo.js";
import type { LatLng, Mode, Place, RouteSummary } from "./types.js";

export const MAX_STOPS = 3;
export const DESTINATION_TOLERANCE_M = 200;
export const MAX_ROUTE_RATIO = 2;

export const FALLBACK_ROUTE_WARNING =
  "Rute memakai estimasi garis lurus cadangan karena penyedia rute utama tidak tersedia.";

/** Server-owned session state. Nothing here comes from the LLM. */
export type GuardContext = {
  origin: LatLng;
  destination: { name: string; location: LatLng };
  mode: Mode;
  detourBudgetS: number;
  baseRoute: RouteSummary;
  /** Registry of places returned by tools in this session, keyed by id. */
  candidates: Map<string, Place>;
};

export type GuardFailureCode =
  | "TOO_MANY_STOPS"
  | "DUPLICATE_STOP"
  | "UNKNOWN_STOP"
  | "DESTINATION_MISMATCH"
  | "ROUTE_TOO_LONG"
  | "OVER_BUDGET"
  | "ROUTE_SOURCE_MISMATCH";

export type GuardStop = { place: Place; etaS: number; dwellS: number };

export type GuardSuccess = {
  ok: true;
  route: RouteSummary;
  stops: GuardStop[];
  delayS: number;
  extraDistanceM: number;
  warnings: string[];
};

export type GuardFailure = {
  ok: false;
  code: GuardFailureCode;
  /** Human-readable reason, returned to the LLM so it can correct itself. */
  message: string;
  details?: Record<string, number>;
};

export type GuardResult = GuardSuccess | GuardFailure;

const fail = (code: GuardFailureCode, message: string, details?: Record<string, number>): GuardFailure =>
  details ? { ok: false, code, message, details } : { ok: false, code, message };

const minutes = (s: number) => Math.round(s / 60);

/** Round required delay up to the next 5-minute increment, capped at 60 min (omitted if > 60). */
export function computeSuggestedBudgetMin(delayS: number): number | undefined {
  const rounded = Math.ceil(delayS / 60 / 5) * 5;
  const clamped = Math.max(5, rounded);
  return clamped <= 60 ? clamped : undefined;
}

function endOf(route: RouteSummary): LatLng | undefined {
  const last = route.geometry[route.geometry.length - 1];
  return last ? { lat: last[0], lng: last[1] } : undefined;
}

function checkDestination(ctx: GuardContext, route: RouteSummary): GuardFailure | undefined {
  const end = endOf(route);
  const gap = end ? haversineM(end, ctx.destination.location) : Infinity;
  if (gap > DESTINATION_TOLERANCE_M) {
    return fail(
      "DESTINATION_MISMATCH",
      `Rute berakhir ${Math.round(gap)} m dari tujuan terkunci "${ctx.destination.name}" (batas ${DESTINATION_TOLERANCE_M} m).`,
      { gapM: Math.round(gap) },
    );
  }
  return undefined;
}

/**
 * ETA (seconds from departure) for each stop. Uses provider leg durations when
 * available, otherwise estimates by position along the new route.
 */
function stopEtas(route: RouteSummary, places: Place[], dwells: number[]): number[] {
  const etas: number[] = [];
  if (route.legDurationsS.length === places.length + 1) {
    let t = 0;
    places.forEach((_, i) => {
      t += route.legDurationsS[i]!;
      etas.push(t);
      t += dwells[i]!;
    });
    return etas;
  }
  let dwellSoFar = 0;
  places.forEach((p, i) => {
    const ratio = route.distanceM > 0 && route.geometry.length >= 2
      ? projectOnPolyline(p.location, route.geometry).alongM / route.distanceM
      : 0;
    etas.push(Math.min(1, ratio) * route.durationS + dwellSoFar);
    dwellSoFar += dwells[i]!;
  });
  return etas;
}

/**
 * Deterministic plan validation. Recomputes the route through the provider and
 * never uses numbers supplied by the LLM. Stops are reordered along the base route.
 */
export async function validatePlan(
  ctx: GuardContext,
  stopIds: string[],
  routes: RouteProvider,
): Promise<GuardResult> {
  if (stopIds.length > MAX_STOPS) {
    return fail("TOO_MANY_STOPS", `Maksimal ${MAX_STOPS} singgahan, diusulkan ${stopIds.length}.`, {
      count: stopIds.length,
    });
  }
  const dup = stopIds.find((id, i) => stopIds.indexOf(id) !== i);
  if (dup !== undefined) return fail("DUPLICATE_STOP", `Singgahan "${dup}" diusulkan lebih dari sekali.`);

  const unknown = stopIds.filter((id) => !ctx.candidates.has(id));
  if (unknown.length > 0) {
    return fail(
      "UNKNOWN_STOP",
      `ID tidak dikenal: ${unknown.join(", ")}. Pakai hanya ID yang dikembalikan tool pencarian pada sesi ini.`,
    );
  }

  if (stopIds.length === 0) {
    const mismatch = checkDestination(ctx, ctx.baseRoute);
    if (mismatch) return mismatch;
    const warnings = ctx.baseRoute.source === "fallback" ? [FALLBACK_ROUTE_WARNING] : [];
    return { ok: true, route: ctx.baseRoute, stops: [], delayS: 0, extraDistanceM: 0, warnings };
  }

  const base = ctx.baseRoute;
  const places = stopIds
    .map((id) => ctx.candidates.get(id)!)
    .map((p) => ({ p, along: base.geometry.length >= 2 ? projectOnPolyline(p.location, base.geometry).alongM : 0 }))
    .sort((a, b) => a.along - b.along)
    .map((x) => x.p);

  const route = await routes.route([ctx.origin, ...places.map((p) => p.location), ctx.destination.location], ctx.mode);

  const mismatch = checkDestination(ctx, route);
  if (mismatch) return mismatch;

  if (route.source !== base.source) {
    return fail(
      "ROUTE_SOURCE_MISMATCH",
      `Sumber rute berbeda (dasar: ${base.source}, usulan: ${route.source}). Selisih durasi tidak dapat dibandingkan secara konsisten.`,
    );
  }

  if (route.durationS > MAX_ROUTE_RATIO * base.durationS) {
    return fail(
      "ROUTE_TOO_LONG",
      `Rute baru ${minutes(route.durationS)} mnt, lebih dari ${MAX_ROUTE_RATIO}x rute dasar ${minutes(base.durationS)} mnt. Pilih tempat yang lebih dekat ke jalur.`,
      { routeS: Math.round(route.durationS), baseS: Math.round(base.durationS) },
    );
  }

  const dwells = places.map((p) => dwellSeconds(p.category));
  const dwellS = dwells.reduce((a, b) => a + b, 0);
  const routeDeltaS = Math.max(0, route.durationS - base.durationS);
  const delayS = routeDeltaS + dwellS;

  if (delayS > ctx.detourBudgetS) {
    const suggested = computeSuggestedBudgetMin(delayS);
    return fail(
      "OVER_BUDGET",
      `Tambahan ${minutes(delayS)} mnt (rute +${minutes(routeDeltaS)} mnt, singgah ~${minutes(dwellS)} mnt) melebihi batas ${minutes(ctx.detourBudgetS)} mnt.${
        suggested ? ` Naikkan batas ke ${suggested} mnt atau kurangi singgahan.` : " Kurangi singgahan atau pilih tempat yang lebih singkat/dekat."
      }`,
      {
        delayS: Math.round(delayS),
        routeDeltaS: Math.round(routeDeltaS),
        dwellS,
        budgetS: ctx.detourBudgetS,
        ...(suggested !== undefined ? { suggestedBudgetMin: suggested } : {}),
      },
    );
  }

  const etas = stopEtas(route, places, dwells);
  const warnings = places.filter((p) => !p.openingHours).map((p) => `${p.name}: jam buka belum terverifikasi`);
  if (route.source === "fallback") warnings.push(FALLBACK_ROUTE_WARNING);

  return {
    ok: true,
    route,
    stops: places.map((place, i) => ({ place, etaS: etas[i]!, dwellS: dwells[i]! })),
    delayS,
    extraDistanceM: route.distanceM - base.distanceM,
    warnings,
  };
}
