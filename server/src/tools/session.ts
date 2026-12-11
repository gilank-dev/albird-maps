import type { LatLng, Mode, Place, PlanRequest, RouteSummary } from "../domain/types.js";
import type { Weather } from "../providers/types.js";

export type RerouteSessionState = {
  readonly fromPlanId: string;
  readonly deadlineS: number;
  readonly elapsedS: number;
  readonly remainingStops: Place[];
  budgetComputed?: boolean;
};

/**
 * Server-owned state of one planning run. The LLM can only read it through tools;
 * origin, destination, mode and budget are frozen at creation (reroutes recompute budget from remaining time once).
 */
export type Session = {
  readonly id: string;
  readonly origin: Readonly<LatLng>;
  readonly destination: Readonly<{ name: string; location: Readonly<LatLng> }>;
  readonly mode: Mode;
  detourBudgetS: number;
  readonly intent: string;
  readonly locale: "id" | "en";
  /** Optional user feedback from a rejected previous plan. */
  readonly revisionNote?: string;
  /** Set when replanning after the user went off-route. */
  readonly reroute?: RerouteSessionState;
  baseRoute?: RouteSummary;
  weather?: Weather;
  /** Registry of places returned by tools in this session. Only these ids may become stops. */
  readonly candidates: Map<string, Place>;
};

export function createSession(
  id: string,
  req: PlanRequest,
  revisionNote?: string,
  reroute?: RerouteSessionState,
): Session {
  const destination = Object.freeze({
    name: req.destination.name,
    location: Object.freeze({ lat: req.destination.location.lat, lng: req.destination.location.lng }),
  });
  const candidates = new Map<string, Place>();
  if (reroute) {
    for (const stop of reroute.remainingStops) {
      candidates.set(stop.id, stop);
    }
  }
  const session: Session = {
    id,
    origin: Object.freeze({ lat: req.origin.lat, lng: req.origin.lng }),
    destination,
    mode: req.mode,
    detourBudgetS: Math.round(req.detourBudgetMin * 60),
    intent: req.intent,
    locale: req.locale ?? "id",
    candidates,
    ...(revisionNote ? { revisionNote } : {}),
    ...(reroute ? { reroute } : {}),
  };
  return session;
}
