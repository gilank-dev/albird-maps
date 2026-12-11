import type { LatLng, Mode, Place, PlanRequest, RouteSummary } from "../domain/types.js";
import type { Weather } from "../providers/types.js";

/**
 * Server-owned state of one planning run. The LLM can only read it through tools;
 * origin, destination, mode and budget are frozen at creation.
 */
export type Session = {
  readonly id: string;
  readonly origin: Readonly<LatLng>;
  readonly destination: Readonly<{ name: string; location: Readonly<LatLng> }>;
  readonly mode: Mode;
  readonly detourBudgetS: number;
  readonly intent: string;
  readonly locale: "id" | "en";
  /** Optional user feedback from a rejected previous plan. */
  readonly revisionNote?: string;
  baseRoute?: RouteSummary;
  weather?: Weather;
  /** Registry of places returned by tools in this session. Only these ids may become stops. */
  readonly candidates: Map<string, Place>;
};

export function createSession(id: string, req: PlanRequest, revisionNote?: string): Session {
  const destination = Object.freeze({
    name: req.destination.name,
    location: Object.freeze({ lat: req.destination.location.lat, lng: req.destination.location.lng }),
  });
  const session: Session = {
    id,
    origin: Object.freeze({ lat: req.origin.lat, lng: req.origin.lng }),
    destination,
    mode: req.mode,
    detourBudgetS: Math.round(req.detourBudgetMin * 60),
    intent: req.intent,
    locale: req.locale ?? "id",
    candidates: new Map(),
    ...(revisionNote ? { revisionNote } : {}),
  };
  return session;
}
