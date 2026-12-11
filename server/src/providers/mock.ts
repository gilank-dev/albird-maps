/**
 * Synthetic, deterministic providers for tests and offline demos (MOCK_PROVIDERS=1).
 * All names are fictitious. Same input always yields the same output.
 */
import { haversineM, samplePolyline } from "../domain/geo.js";
import type { LatLng, Mode, Place, RouteStep, RouteSummary } from "../domain/types.js";
import type { PoiCategory, Providers, Weather } from "./types.js";

/** Average speeds in m/s. Distances are scaled by ROAD_FACTOR to mimic real road networks. */
const SPEED_MS: Record<Mode, number> = {
  "driving-car": 8.3, // ~30 km/h urban
  "cycling-regular": 4.2,
  "foot-walking": 1.4,
};
const ROAD_FACTOR = 1.25;
const POINT_SPACING_M = 100;
const DEFAULT_CENTER: LatLng = { lat: -6.5971, lng: 106.806 };

/** FNV-1a 32-bit hash. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic pseudo-random in [0, 1) from a seed string. */
const rand = (seed: string) => hash(seed) / 0x1_0000_0000;

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function offset(p: LatLng, northM: number, eastM: number): LatLng {
  const dLat = northM / 111_320;
  const dLng = eastM / (111_320 * Math.cos((p.lat * Math.PI) / 180));
  return { lat: round6(p.lat + dLat), lng: round6(p.lng + dLng) };
}

function interpolate(a: LatLng, b: LatLng): [number, number][] {
  const n = Math.max(1, Math.ceil(haversineM(a, b) / POINT_SPACING_M));
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    out.push([round6(a.lat + (b.lat - a.lat) * t), round6(a.lng + (b.lng - a.lng) * t)]);
  }
  return out;
}

function mockRoute(waypoints: LatLng[], mode: Mode): RouteSummary {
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
    geometry.push(...interpolate(a, b));
    const isLast = i === waypoints.length - 2;
    steps.push({
      instruction: i === 0 ? "Berangkat dan ikuti jalan utama" : "Lanjutkan perjalanan dari titik singgah",
      distanceM: d,
      durationS: dur,
      name: "Jalan Contoh",
      location: a,
    });
    if (!isLast) {
      steps.push({ instruction: `Tiba di singgahan ${i + 1}`, distanceM: 0, durationS: 0, location: b });
    }
  }
  const end = waypoints[waypoints.length - 1]!;
  geometry.push([end.lat, end.lng]);
  steps.push({ instruction: "Tiba di tujuan", distanceM: 0, durationS: 0, location: end });
  const durationS = legDurationsS.reduce((x, y) => x + y, 0);
  return { distanceM, durationS, geometry, steps, legDurationsS, source: "mock" };
}

const NAMES: Record<PoiCategory, string[]> = {
  restaurant: ["Rumah Makan Sederhana Rasa", "Warung Nasi Bu Contoh", "Dapur Koridor", "RM Padang Fiktif"],
  cafe: ["Kopi Jalan Terus", "Kedai Kopi Singgah", "Kafe Pagi Cerah"],
  fast_food: ["Bubur Ayam Pak Contoh", "Roti Bakar Kilat", "Ayam Goreng Cepat Saji"],
  fuel: ["SPBU Contoh 34.000", "SPBU Koridor 31.001", "Pom Bensin Mini Fiktif"],
  atm: ["ATM Bank Contoh", "ATM Center Koridor", "ATM Bersama Fiktif"],
  pharmacy: ["Apotek Sehat Contoh", "Apotek Koridor Farma", "Toko Obat Fiktif"],
  convenience: ["Minimarket Contoh", "Toko Kelontong Singgah", "Mart 24 Fiktif"],
  charging_station: ["SPKLU Contoh", "Charging Koridor"],
  toilets: ["Toilet Umum Contoh", "Rest Area Fiktif"],
};

const SAMPLE_HOURS = ["Mo-Su 06:00-22:00", "24/7", "Mo-Sa 07:00-21:00"];

function mockAlongRoute(geometry: [number, number][], category: PoiCategory, corridorM: number, max: number): Place[] {
  if (geometry.length < 2 || max <= 0) return [];
  const anchors = samplePolyline(geometry, 12).slice(1, -1);
  const names = NAMES[category];
  const out: Place[] = [];
  const count = Math.min(max, anchors.length, 6);
  for (let i = 0; i < count; i++) {
    const seed = `${category}:${i}:${geometry[0]!.join(",")}:${geometry[geometry.length - 1]!.join(",")}`;
    // Spread picks across the route deterministically.
    const anchor = anchors[Math.floor(rand(`${seed}:a`) * anchors.length)]!;
    // Perpendicular-ish offset between 20 m and 85% of the corridor, either side.
    const dist = 20 + rand(`${seed}:d`) * (corridorM * 0.85 - 20);
    const sign = rand(`${seed}:s`) < 0.5 ? -1 : 1;
    const angle = rand(`${seed}:t`) * Math.PI * 2;
    const loc = offset({ lat: anchor[0], lng: anchor[1] }, sign * dist * Math.sin(angle), dist * Math.cos(angle));
    const place: Place = {
      id: `mock-${category}-${hash(seed).toString(36)}`,
      name: `${names[i % names.length]!}${i >= names.length ? ` ${i + 1}` : ""}`,
      category,
      location: loc,
      address: "Jl. Contoh Koridor (data sintetis)",
    };
    if (i % 2 === 0) place.openingHours = SAMPLE_HOURS[i % SAMPLE_HOURS.length]!;
    out.push(place);
  }
  return out;
}

const GEO_SUFFIXES = ["", " Utara", " Selatan", " Timur", " Barat"];

function titleCase(s: string): string {
  return s.replace(/\S+/g, (w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase());
}

function mockGeocode(query: string, near?: LatLng): Place[] {
  const q = query.trim().replace(/\s+/g, " ");
  const center = near ?? DEFAULT_CENTER;
  return GEO_SUFFIXES.map((suffix, i) => {
    const seed = `${q.toLowerCase()}:${i}`;
    const distM = 1000 + rand(`${seed}:d`) * 4000;
    const angle = rand(`${seed}:a`) * Math.PI * 2;
    return {
      id: `mock-geo-${hash(seed).toString(36)}`,
      name: `${titleCase(q)}${suffix}`,
      category: "place",
      location: offset(center, distM * Math.sin(angle), distM * Math.cos(angle)),
      address: `Kota Contoh, ${Math.round(distM / 100) / 10} km dari titik acuan (data sintetis)`,
    };
  });
}

export type MockOptions = { raining?: boolean };

export function createMockProviders(opts: MockOptions = {}): Providers {
  const weather: Weather = opts.raining
    ? { temperatureC: 24, precipitationMm: 3.2, weatherCode: 63, isRaining: true, summary: "Hujan sedang" }
    : { temperatureC: 29, precipitationMm: 0, weatherCode: 1, isRaining: false, summary: "Cerah berawan" };
  return {
    routes: { route: async (w, m) => mockRoute(w, m) },
    geocode: { search: async (q, near) => mockGeocode(q, near) },
    places: { alongRoute: async (g, c, o) => mockAlongRoute(g, c, o.corridorM, o.max) },
    weather: { current: async () => ({ ...weather }) },
  };
}
