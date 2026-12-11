import type { LatLng } from "./types.js";

const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineM(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

type XY = { x: number; y: number };

/** Local equirectangular projection around a reference latitude, in metres. */
function project(p: LatLng, refLat: number): XY {
  return { x: rad(p.lng) * R * Math.cos(rad(refLat)), y: rad(p.lat) * R };
}

export type Projection = {
  /** Distance from the point to the polyline, metres. */
  distanceM: number;
  /** Distance along the polyline to the closest point, metres. */
  alongM: number;
  segmentIndex: number;
};

/** Closest point of a [lat,lng] polyline to a point. Polyline needs >= 2 points. */
export function projectOnPolyline(point: LatLng, line: [number, number][]): Projection {
  if (line.length < 2) throw new Error("polyline needs at least 2 points");
  const ref = point.lat;
  const p = project(point, ref);
  let best: Projection = { distanceM: Infinity, alongM: 0, segmentIndex: 0 };
  let acc = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [aLat, aLng] = line[i]!;
    const [bLat, bLng] = line[i + 1]!;
    const a = project({ lat: aLat, lng: aLng }, ref);
    const b = project({ lat: bLat, lng: bLng }, ref);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const segLen = Math.sqrt(len2);
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    const cx = a.x + t * dx;
    const cy = a.y + t * dy;
    const dist = Math.hypot(p.x - cx, p.y - cy);
    if (dist < best.distanceM) best = { distanceM: dist, alongM: acc + t * segLen, segmentIndex: i };
    acc += segLen;
  }
  return best;
}

/** Evenly thin a polyline down to at most `max` points, always keeping the endpoints. */
export function samplePolyline<T>(line: T[], max: number): T[] {
  if (max < 2) throw new Error("max must be at least 2");
  if (line.length <= max) return line;
  const out: T[] = [];
  const step = (line.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(line[Math.round(i * step)]!);
  return out;
}
