import { haversineM } from "../domain/geo.js";
import type { LatLng, Mode, RouteStep, RouteSummary } from "../domain/types.js";

const SPEED_MS: Record<Mode, number> = {
  "driving-car": 8.3,
  "cycling-regular": 4.2,
  "foot-walking": 1.4,
};
const ROAD_FACTOR = 1.25;
const POINT_SPACING_M = 120;
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function interpolatePoints(a: LatLng, b: LatLng): [number, number][] {
  const n = Math.max(1, Math.ceil(haversineM(a, b) / POINT_SPACING_M));
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    out.push([round6(a.lat + (b.lat - a.lat) * t), round6(a.lng + (b.lng - a.lng) * t)]);
  }
  return out;
}

/**
 * Honest straight-line distance/duration fallback labeled `source: "fallback"`, used only
 * when external routing providers time out or fail.
 */
export function fallbackRoute(waypoints: LatLng[], mode: Mode): RouteSummary {
  if (waypoints.length < 2) throw new Error("route needs at least 2 waypoints");
  const geometry: [number, number][] = [];
  const steps: RouteStep[] = [];
  const legDurationsS: number[] = [];
  let distanceM = 0;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i]!;
    const b = waypoints[i + 1]!;
    const d = haversineM(a, b) * ROAD_FACTOR;
    const dur = d / SPEED_MS[mode];
    distanceM += d;
    legDurationsS.push(dur);
    geometry.push(...interpolatePoints(a, b));
    steps.push({
      instruction: i === 0 ? "Ikuti arah menuju tujuan (estimasi cadangan)" : `Lanjut dari singgahan ${i}`,
      distanceM: d,
      durationS: dur,
      location: a,
    });
  }

  const end = waypoints[waypoints.length - 1]!;
  geometry.push([round6(end.lat), round6(end.lng)]);
  steps.push({ instruction: "Tiba di tujuan", distanceM: 0, durationS: 0, location: end });
  const durationS = legDurationsS.reduce((x, y) => x + y, 0);

  return { distanceM, durationS, geometry, steps, legDurationsS, source: "fallback" };
}
