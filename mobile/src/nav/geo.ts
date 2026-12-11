import type { LatLng } from "@/api/types";

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export function haversineM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Forward compass bearing in degrees [0, 360) clockwise from true north. */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((toDeg(Math.atan2(y, x)) % 360) + 360) % 360;
}

export function polylineLengthM(geometry: [number, number][]): number {
  if (geometry.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < geometry.length - 1; i++) {
    const a = { lat: geometry[i]![0], lng: geometry[i]![1] };
    const b = { lat: geometry[i + 1]![0], lng: geometry[i + 1]![1] };
    total += haversineM(a, b);
  }
  return total;
}

type XY = { x: number; y: number };
function localXY(p: LatLng, refLat: number): XY {
  return { x: toRad(p.lng) * EARTH_RADIUS_M * Math.cos(toRad(refLat)), y: toRad(p.lat) * EARTH_RADIUS_M };
}

export type PolylineProjection = {
  distanceM: number;
  alongM: number;
  nearest: LatLng;
  segmentIndex: number;
  totalM: number;
};

/** Project a point onto the closest segment of a [lat, lng] polyline. */
export function projectOnPolyline(point: LatLng, geometry: [number, number][]): PolylineProjection {
  if (geometry.length === 0) {
    return { distanceM: 0, alongM: 0, nearest: point, segmentIndex: 0, totalM: 0 };
  }
  if (geometry.length === 1) {
    const only = { lat: geometry[0]![0], lng: geometry[0]![1] };
    return { distanceM: haversineM(point, only), alongM: 0, nearest: only, segmentIndex: 0, totalM: 0 };
  }

  const refLat = point.lat;
  const p = localXY(point, refLat);
  let bestDist = Infinity;
  let bestAlong = 0;
  let bestNearest: LatLng = { lat: geometry[0]![0], lng: geometry[0]![1] };
  let bestSeg = 0;
  let accM = 0;

  for (let i = 0; i < geometry.length - 1; i++) {
    const aLatLng: LatLng = { lat: geometry[i]![0], lng: geometry[i]![1] };
    const bLatLng: LatLng = { lat: geometry[i + 1]![0], lng: geometry[i + 1]![1] };
    const a = localXY(aLatLng, refLat);
    const b = localXY(bLatLng, refLat);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const segLen = haversineM(aLatLng, bLatLng);
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    const cx = a.x + t * dx;
    const cy = a.y + t * dy;
    const dist = Math.hypot(p.x - cx, p.y - cy);
    if (dist < bestDist) {
      bestDist = dist;
      bestAlong = accM + t * segLen;
      bestNearest = {
        lat: aLatLng.lat + t * (bLatLng.lat - aLatLng.lat),
        lng: aLatLng.lng + t * (bLatLng.lng - aLatLng.lng),
      };
      bestSeg = i;
    }
    accM += segLen;
  }

  return { distanceM: bestDist, alongM: bestAlong, nearest: bestNearest, segmentIndex: bestSeg, totalM: accM };
}

export type InterpolatedPosition = {
  location: LatLng;
  bearing: number;
  clampedAlongM: number;
  totalM: number;
};

/** Interpolate position and heading at `distanceM` along a [lat, lng] polyline. */
export function interpolateAlongPolyline(geometry: [number, number][], distanceM: number): InterpolatedPosition {
  if (geometry.length === 0) {
    throw new Error("geometry must contain at least one point");
  }
  if (geometry.length === 1) {
    return {
      location: { lat: geometry[0]![0], lng: geometry[0]![1] },
      bearing: 0,
      clampedAlongM: 0,
      totalM: 0,
    };
  }

  const totalM = polylineLengthM(geometry);
  const targetM = Math.max(0, Math.min(totalM, distanceM));
  let accM = 0;

  for (let i = 0; i < geometry.length - 1; i++) {
    const a: LatLng = { lat: geometry[i]![0], lng: geometry[i]![1] };
    const b: LatLng = { lat: geometry[i + 1]![0], lng: geometry[i + 1]![1] };
    const segM = haversineM(a, b);
    if (accM + segM >= targetM || i === geometry.length - 2) {
      const ratio = segM === 0 ? 0 : Math.max(0, Math.min(1, (targetM - accM) / segM));
      return {
        location: {
          lat: a.lat + (b.lat - a.lat) * ratio,
          lng: a.lng + (b.lng - a.lng) * ratio,
        },
        bearing: segM > 0.1 ? bearingDeg(a, b) : 0,
        clampedAlongM: targetM,
        totalM,
      };
    }
    accM += segM;
  }

  const last = geometry[geometry.length - 1]!;
  return {
    location: { lat: last[0], lng: last[1] },
    bearing: 0,
    clampedAlongM: totalM,
    totalM,
  };
}

/** Split polyline into [completed, remaining] portions at `distanceM` from the start. */
export function splitPolylineAtDistance(
  geometry: [number, number][],
  distanceM: number,
): { completed: [number, number][]; remaining: [number, number][] } {
  if (geometry.length < 2) {
    return { completed: [...geometry], remaining: [...geometry] };
  }
  const totalM = polylineLengthM(geometry);
  const clamped = Math.max(0, Math.min(totalM, distanceM));
  if (clamped <= 0) {
    return { completed: [geometry[0]!], remaining: [...geometry] };
  }
  if (clamped >= totalM) {
    return { completed: [...geometry], remaining: [geometry[geometry.length - 1]!] };
  }

  const completed: [number, number][] = [geometry[0]!];
  const remaining: [number, number][] = [];
  let accM = 0;
  let splitDone = false;

  for (let i = 0; i < geometry.length - 1; i++) {
    const a: LatLng = { lat: geometry[i]![0], lng: geometry[i]![1] };
    const b: LatLng = { lat: geometry[i + 1]![0], lng: geometry[i + 1]![1] };
    const segM = haversineM(a, b);

    if (!splitDone && accM + segM >= clamped) {
      const t = segM === 0 ? 0 : Math.max(0, Math.min(1, (clamped - accM) / segM));
      const splitPt: [number, number] = [a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t];
      completed.push(splitPt);
      remaining.push(splitPt, geometry[i + 1]!);
      splitDone = true;
    } else if (!splitDone) {
      completed.push(geometry[i + 1]!);
    } else {
      remaining.push(geometry[i + 1]!);
    }
    accM += segM;
  }

  return { completed, remaining };
}

/** Shift `origin` perpendicular to `bearing` by `offsetM` metres (used for deterministic off-route simulation). */
export function offsetPerpendicularM(origin: LatLng, bearing: number, offsetM: number): LatLng {
  const perpRad = toRad((bearing + 90) % 360);
  const northM = Math.cos(perpRad) * offsetM;
  const eastM = Math.sin(perpRad) * offsetM;
  const dLat = northM / 111_320;
  const dLng = eastM / (111_320 * Math.max(0.1, Math.cos(toRad(origin.lat))));
  return { lat: origin.lat + dLat, lng: origin.lng + dLng };
}
