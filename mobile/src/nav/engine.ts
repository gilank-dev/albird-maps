import type { LatLng, Plan, PlanStop, RouteStep, RouteSummary } from "@/api/types";
import {
  haversineM,
  polylineLengthM,
  projectOnPolyline,
  splitPolylineAtDistance,
} from "@/nav/geo";

export const STOP_VISITED_RADIUS_M = 50;
export const ARRIVAL_RADIUS_M = 50;
export const OFF_ROUTE_TRIGGER_M = 60;
export const OFF_ROUTE_RECOVER_M = 40;
export const OFF_ROUTE_MAX_ACCURACY_M = 50;
export const OFF_ROUTE_CONSECUTIVE_COUNT = 3;

export type OffRouteState = {
  isOffRoute: boolean;
  consecutiveCount: number;
  lastOffRouteM: number;
};

export const INITIAL_OFF_ROUTE_STATE: OffRouteState = {
  isOffRoute: false,
  consecutiveCount: 0,
  lastOffRouteM: 0,
};

/**
 * Evaluate GPS reading for off-route detection with hysteresis and accuracy filter
 * (Audit Finding #11: ignore accuracy > 50m, trigger on 3 consecutive > 60m, recover < 40m).
 */
export function evaluateOffRoute(
  prev: OffRouteState,
  reading: { distanceFromRouteM: number; accuracyM?: number },
): OffRouteState {
  if (reading.accuracyM !== undefined && reading.accuracyM > OFF_ROUTE_MAX_ACCURACY_M) {
    return prev;
  }

  const d = reading.distanceFromRouteM;
  if (d > OFF_ROUTE_TRIGGER_M) {
    const nextCount = prev.consecutiveCount + 1;
    return {
      isOffRoute: prev.isOffRoute || nextCount >= OFF_ROUTE_CONSECUTIVE_COUNT,
      consecutiveCount: nextCount,
      lastOffRouteM: Math.round(d),
    };
  }

  if (d < OFF_ROUTE_RECOVER_M) {
    return INITIAL_OFF_ROUTE_STATE;
  }

  // Hysteresis band [40m .. 60m]: keep active state until < 40m, or reset count if not yet triggered.
  return prev.isOffRoute
    ? { ...prev, lastOffRouteM: Math.round(d) }
    : INITIAL_OFF_ROUTE_STATE;
}

export type ActiveStepInfo = {
  step: RouteStep;
  nextStep?: RouteStep;
  stepIndex: number;
  distanceToTurnM: number;
};

/** Find the current active turn-by-turn maneuver step based on distance progressed along route. */
export function getCurrentStep(route: RouteSummary, alongM: number): ActiveStepInfo {
  const steps = route.steps;
  if (steps.length === 0) {
    const fallbackEnd = route.geometry[route.geometry.length - 1] ?? [0, 0];
    return {
      step: {
        instruction: "Ikuti jalur menuju tujuan",
        distanceM: route.distanceM,
        durationS: route.durationS,
        location: { lat: fallbackEnd[0], lng: fallbackEnd[1] },
      },
      stepIndex: 0,
      distanceToTurnM: Math.max(0, route.distanceM - alongM),
    };
  }

  let accM = 0;
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i]!;
    const segEnd = accM + Math.max(0, st.distanceM);
    if (alongM <= segEnd || i === steps.length - 1) {
      return {
        step: st,
        ...(steps[i + 1] ? { nextStep: steps[i + 1] } : {}),
        stepIndex: i,
        distanceToTurnM: Math.max(0, Math.round(segEnd - alongM)),
      };
    }
    accM = segEnd;
  }

  const last = steps[steps.length - 1]!;
  return {
    step: last,
    stepIndex: steps.length - 1,
    distanceToTurnM: 0,
  };
}

export function formatArrivalClock(nowMs: number, remainingDurationS: number): string {
  const arrival = new Date(nowMs + Math.max(0, remainingDurationS) * 1000);
  const hh = String(arrival.getHours()).padStart(2, "0");
  const mm = String(arrival.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export type NavSnapshot = {
  alongM: number;
  totalM: number;
  progressRatio: number;
  distanceFromRouteM: number;
  remainingDistanceM: number;
  remainingDurationS: number;
  etaClock: string;
  activeStep: ActiveStepInfo;
  nextStop?: { stop: PlanStop; index: number; distanceM: number; remainingS: number };
  visitedStopIds: string[];
  hasArrived: boolean;
  completedGeometry: [number, number][];
  remainingGeometry: [number, number][];
};

/** Compute full pure navigation state from the current user location and route plan. */
export function computeNavSnapshot(
  plan: Plan,
  position: LatLng,
  prevVisitedStopIds: string[],
  nowMs = Date.now(),
): NavSnapshot {
  const geom = plan.route.geometry;
  const proj = projectOnPolyline(position, geom);
  const geomTotalM = Math.max(1, polylineLengthM(geom));
  const progressRatio = Math.max(0, Math.min(1, proj.alongM / geomTotalM));

  const totalDistanceM = Math.max(geomTotalM, plan.route.distanceM);
  const remainingDistanceM = Math.max(0, Math.round(totalDistanceM * (1 - progressRatio)));
  const remainingDurationS = Math.max(0, Math.round(plan.route.durationS * (1 - progressRatio)));
  const etaClock = formatArrivalClock(nowMs, remainingDurationS);

  const visitedSet = new Set(prevVisitedStopIds);
  for (const stop of plan.stops) {
    if (!visitedSet.has(stop.place.id)) {
      if (haversineM(position, stop.place.location) <= STOP_VISITED_RADIUS_M) {
        visitedSet.add(stop.place.id);
      }
    }
  }
  const visitedStopIds = plan.stops.map((s) => s.place.id).filter((id) => visitedSet.has(id));

  let nextStop: NavSnapshot["nextStop"];
  for (let i = 0; i < plan.stops.length; i++) {
    const stop = plan.stops[i]!;
    if (!visitedSet.has(stop.place.id)) {
      const stopProj = projectOnPolyline(stop.place.location, geom);
      const distToStop = Math.max(0, Math.round(Math.max(0, stopProj.alongM - proj.alongM)));
      const stopRatio = Math.max(0, Math.min(1, distToStop / geomTotalM));
      nextStop = {
        stop,
        index: i + 1,
        distanceM: distToStop,
        remainingS: Math.max(0, Math.round(stopRatio * plan.route.durationS)),
      };
      break;
    }
  }

  const distToDest = haversineM(position, plan.destination.location);
  const hasArrived = distToDest <= ARRIVAL_RADIUS_M || (progressRatio >= 0.995 && remainingDistanceM <= 25);

  // Align step lookup with route.distanceM scale so step distance sums match remaining distance.
  const scaledAlongM = progressRatio * plan.route.distanceM;
  const activeStep = getCurrentStep(plan.route, scaledAlongM);

  const { completed, remaining } = splitPolylineAtDistance(geom, proj.alongM);

  return {
    alongM: proj.alongM,
    totalM: geomTotalM,
    progressRatio,
    distanceFromRouteM: proj.distanceM,
    remainingDistanceM,
    remainingDurationS,
    etaClock,
    activeStep,
    ...(nextStop ? { nextStop } : {}),
    visitedStopIds,
    hasArrived,
    completedGeometry: completed,
    remainingGeometry: remaining,
  };
}
