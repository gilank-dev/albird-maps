/**
 * Estimated time spent at a stop, per OSM category. These are rough category
 * heuristics (PRD section 11), not measured queue times, and the UI labels them as estimates.
 */
const DWELL_MIN: Record<string, number> = {
  restaurant: 25,
  cafe: 15,
  fast_food: 12,
  fuel: 5,
  atm: 3,
  pharmacy: 6,
  convenience: 6,
  charging_station: 30,
  toilets: 5,
};

/** Used for places whose category is not in the table, e.g. a geocoded named place. */
export const DEFAULT_DWELL_MIN = 10;

export function dwellSeconds(category: string): number {
  return (DWELL_MIN[category] ?? DEFAULT_DWELL_MIN) * 60;
}
