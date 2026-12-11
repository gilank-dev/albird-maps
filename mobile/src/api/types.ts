// AUTO-SYNCED from server/src/domain/types.ts via "npm run sync-types". Do not edit manually.
export type LatLng = { lat: number; lng: number };

export const MODES = ["driving-car", "cycling-regular", "foot-walking"] as const;
export type Mode = (typeof MODES)[number];

export type Place = {
  id: string;
  name: string;
  category: string;
  location: LatLng;
  address?: string;
  openingHours?: string;
};

export type RouteStep = {
  instruction: string;
  distanceM: number;
  durationS: number;
  name?: string;
  location: LatLng;
};

export type RouteSource = "ors" | "osrm" | "fallback" | "mock";

/** geometry is [lat, lng] pairs. */
export type RouteSummary = {
  distanceM: number;
  durationS: number;
  geometry: [number, number][];
  steps: RouteStep[];
  /** Duration of each leg between consecutive waypoints, in seconds. */
  legDurationsS: number[];
  source: RouteSource;
};

export type PlanStop = {
  place: Place;
  etaS: number;
  dwellS: number;
  reason: string;
};

export type Plan = {
  id: string;
  mode: Mode;
  origin: LatLng;
  destination: { name: string; location: LatLng };
  detourBudgetS: number;
  baseRoute: RouteSummary;
  route: RouteSummary;
  stops: PlanStop[];
  delayS: number;
  extraDistanceM: number;
  summary: string;
  warnings: string[];
  rerouteOf?: string;
};

export type AuditKind = "intent" | "tool_call" | "tool_result" | "guard" | "agent" | "gate";

export type AuditEntry = {
  t: number;
  kind: AuditKind;
  name?: string;
  ok?: boolean;
  text: string;
};

export type PlanStatus = "planning" | "awaiting_approval" | "approved" | "rejected" | "failed" | "superseded";

export type PlanRequest = {
  origin: LatLng;
  destination: { name: string; location: LatLng };
  mode: Mode;
  detourBudgetMin: number;
  intent: string;
  locale?: "id" | "en";
  revisionNote?: string;
};

/** Body of POST /api/plans for a reroute: destination, mode and budget are inherited server-side. */
export type RerouteRequest = {
  origin: LatLng;
  rerouteFromPlanId: string;
  visitedStopIds?: string[];
  elapsedS?: number;
  locale?: "id" | "en";
};
