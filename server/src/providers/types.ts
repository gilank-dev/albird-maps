import type { LatLng, Mode, Place, RouteSummary } from "../domain/types.js";

/** OSM categories the agent may search along a route (SPEC section 4). */
export const POI_CATEGORIES = [
  "restaurant",
  "cafe",
  "fast_food",
  "fuel",
  "atm",
  "pharmacy",
  "convenience",
  "charging_station",
  "toilets",
] as const;
export type PoiCategory = (typeof POI_CATEGORIES)[number];

/**
 * Computes a route through the given waypoints, in order.
 * Must return one entry in `legDurationsS` per consecutive waypoint pair when the
 * provider supports it; an empty array means "unknown" and callers estimate.
 */
export interface RouteProvider {
  route(waypoints: LatLng[], mode: Mode): Promise<RouteSummary>;
}

export interface GeocodeProvider {
  /** Free-text place search, optionally biased towards a point. */
  search(query: string, near?: LatLng): Promise<Place[]>;
}

export type CorridorOptions = {
  /** Max distance from the route polyline, metres. */
  corridorM: number;
  max: number;
};

export interface PlacesProvider {
  /** Places of one category within `corridorM` of a [lat,lng] polyline. */
  alongRoute(geometry: [number, number][], category: PoiCategory, opts: CorridorOptions): Promise<Place[]>;
}

export type Weather = {
  temperatureC: number;
  precipitationMm: number;
  /** WMO weather code as returned by Open-Meteo. */
  weatherCode: number;
  isRaining: boolean;
  summary: string;
};

export interface WeatherProvider {
  current(at: LatLng): Promise<Weather>;
}

export type Providers = {
  routes: RouteProvider;
  geocode: GeocodeProvider;
  places: PlacesProvider;
  weather: WeatherProvider;
};
