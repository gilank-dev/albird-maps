import { projectOnPolyline } from "../domain/geo.js";
import type { LatLng, Place } from "../domain/types.js";
import { fetchJsonWithTimeout, TtlCache } from "./cache.js";
import type { CorridorOptions, PlacesProvider, PoiCategory } from "./types.js";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type OverpassResponse = {
  elements?: OverpassElement[];
};

type PhotonPoiResponse = {
  features?: Array<{
    geometry?: { coordinates?: [number, number] };
    properties?: {
      osm_type?: string;
      osm_id?: number;
      name?: string;
      street?: string;
      housenumber?: string;
      district?: string;
      city?: string;
      county?: string;
    };
  }>;
};

const CATEGORY_FILTER: Record<PoiCategory, string[]> = {
  restaurant: ['["amenity"="restaurant"]'],
  cafe: ['["amenity"="cafe"]'],
  fast_food: ['["amenity"="fast_food"]'],
  fuel: ['["amenity"="fuel"]'],
  atm: ['["amenity"="atm"]', '["amenity"="bank"]["atm"="yes"]'],
  pharmacy: ['["amenity"="pharmacy"]'],
  convenience: ['["shop"="convenience"]', '["shop"="supermarket"]'],
  charging_station: ['["amenity"="charging_station"]'],
  toilets: ['["amenity"="toilets"]'],
};

const PHOTON_CATEGORY_SPEC: Record<PoiCategory, { osmTag: string; queries: string[] }> = {
  fuel: { osmTag: "amenity:fuel", queries: ["SPBU", "fuel"] },
  cafe: { osmTag: "amenity:cafe", queries: ["kopi", "cafe"] },
  fast_food: { osmTag: "amenity:fast_food", queries: ["ayam", "food"] },
  restaurant: { osmTag: "amenity:restaurant", queries: ["warung", "rumah makan"] },
  atm: { osmTag: "amenity:atm", queries: ["ATM"] },
  pharmacy: { osmTag: "amenity:pharmacy", queries: ["apotek", "pharmacy"] },
  convenience: { osmTag: "shop:convenience", queries: ["mart", "minimarket"] },
  charging_station: { osmTag: "amenity:charging_station", queries: ["SPKLU", "charging"] },
  toilets: { osmTag: "amenity:toilets", queries: ["toilet"] },
};

const DEFAULT_CATEGORY_LABEL: Partial<Record<PoiCategory, string>> = {
  atm: "ATM",
  fuel: "SPBU",
  toilets: "Toilet Umum",
  charging_station: "SPKLU",
};

type BBox = { south: number; west: number; north: number; east: number };

function computeRouteBBox(geometry: [number, number][], corridorM: number): BBox {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of geometry) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  const padLat = Math.max(0.005, (corridorM + 200) / 111_320);
  const cosLat = Math.max(0.2, Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180));
  const padLng = Math.max(0.005, (corridorM + 200) / (111_320 * cosLat));
  return {
    south: minLat - padLat,
    west: minLng - padLng,
    north: maxLat + padLat,
    east: maxLng + padLng,
  };
}

function buildOverpassBboxQuery(bbox: BBox, category: PoiCategory): string {
  const filters = CATEGORY_FILTER[category];
  const box = `${bbox.south.toFixed(5)},${bbox.west.toFixed(5)},${bbox.north.toFixed(5)},${bbox.east.toFixed(5)}`;
  const clauses: string[] = [];
  for (const tagFilter of filters) {
    clauses.push(`node${tagFilter}(${box});`);
    clauses.push(`way${tagFilter}(${box});`);
  }
  return `[out:json][timeout:6];(\n${clauses.join("\n")}\n);out center 50;`;
}

function formatAddress(tags: Record<string, string>): string | undefined {
  const street = tags["addr:street"]?.trim();
  const num = tags["addr:housenumber"]?.trim();
  const city = tags["addr:city"]?.trim() || tags["addr:suburb"]?.trim();
  const parts: string[] = [];
  if (street) parts.push(num ? `${street} No. ${num}` : street);
  if (city) parts.push(city);
  return parts.length > 0 ? parts.join(", ") : undefined;
}

function toPlace(el: OverpassElement, category: PoiCategory): Place | undefined {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (typeof lat !== "number" || typeof lng !== "number") return undefined;

  const tags = el.tags ?? {};
  const rawName = tags.name?.trim() || tags.brand?.trim() || tags.operator?.trim();
  const fallbackLabel = DEFAULT_CATEGORY_LABEL[category];
  const name = rawName
    ? fallbackLabel && rawName.toLowerCase() !== fallbackLabel.toLowerCase() && !rawName.includes(fallbackLabel) && category === "atm"
      ? `ATM ${rawName}`
      : rawName
    : fallbackLabel;

  if (!name) return undefined;

  const address = formatAddress(tags);
  const openingHours = tags.opening_hours?.trim();
  const location: LatLng = { lat, lng };

  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    category,
    location,
    ...(address ? { address } : {}),
    ...(openingHours ? { openingHours } : {}),
  };
}

async function fetchPhotonCorridorFallback(
  bbox: BBox,
  category: PoiCategory,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<Place[]> {
  const spec = PHOTON_CATEGORY_SPEC[category];
  const bboxParam = `${bbox.west.toFixed(4)},${bbox.south.toFixed(4)},${bbox.east.toFixed(4)},${bbox.north.toFixed(4)}`;

  for (const term of spec.queries) {
    const params = new URLSearchParams({
      q: term,
      osm_tag: spec.osmTag,
      bbox: bboxParam,
      limit: "15",
    });
    try {
      const data = await fetchJsonWithTimeout<PhotonPoiResponse>(
        `https://photon.komoot.io/api?${params.toString()}`,
        { method: "GET", headers: { accept: "application/json", "user-agent": "AlbirdMaps/0.1 (TechLeague2026)" } },
        timeoutMs,
        fetchImpl,
      );
      const out: Place[] = [];
      for (const f of data.features ?? []) {
        const coords = f.geometry?.coordinates;
        const p = f.properties;
        if (!coords || !p) continue;
        const name = p.name?.trim() || DEFAULT_CATEGORY_LABEL[category];
        if (!name) continue;
        const streetLine = p.street ? (p.housenumber ? `${p.street} ${p.housenumber}` : p.street) : undefined;
        const address = [streetLine, p.district, p.city || p.county].filter(Boolean).join(", ");
        out.push({
          id: `osm-${p.osm_type ?? "n"}-${p.osm_id ?? `${coords[1].toFixed(5)}-${coords[0].toFixed(5)}`}`,
          name,
          category,
          location: { lat: coords[1], lng: coords[0] },
          ...(address ? { address } : {}),
        });
      }
      if (out.length > 0) return out;
    } catch (err) {
      console.warn(`Photon POI fallback failed for ${category}/${term}:`, err);
    }
  }
  return [];
}

export function createOverpassPlacesProvider(opts: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  cache?: TtlCache<Place[]>;
} = {}): PlacesProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 6_000;
  const cache = opts.cache ?? new TtlCache<Place[]>(15 * 60_000);

  return {
    async alongRoute(geometry: [number, number][], category: PoiCategory, options: CorridorOptions): Promise<Place[]> {
      if (geometry.length < 2 || options.max <= 0) return [];
      const bbox = computeRouteBBox(geometry, options.corridorM);
      const key = `${category}:${options.corridorM}:${bbox.south.toFixed(3)},${bbox.west.toFixed(3)},${bbox.north.toFixed(
        3,
      )},${bbox.east.toFixed(3)}`;
      const cached = cache.get(key);
      if (cached) return cached.slice(0, options.max);

      const query = buildOverpassBboxQuery(bbox, category);
      let candidates: Place[] = [];

      for (const endpoint of OVERPASS_ENDPOINTS) {
        try {
          const response = await fetchJsonWithTimeout<OverpassResponse>(
            endpoint,
            {
              method: "POST",
              headers: {
                accept: "application/json",
                "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
                "user-agent": "AlbirdMaps/0.1 (TechLeague2026)",
              },
              body: `data=${encodeURIComponent(query)}`,
            },
            timeoutMs,
            fetchImpl,
          );
          const parsed = (response.elements ?? [])
            .map((el) => toPlace(el, category))
            .filter((p): p is Place => Boolean(p));
          if (parsed.length > 0) {
            candidates = parsed;
            break;
          }
        } catch (err) {
          console.warn(`Overpass endpoint ${endpoint} failed:`, err);
        }
      }

      if (candidates.length === 0) {
        candidates = await fetchPhotonCorridorFallback(bbox, category, fetchImpl, Math.min(timeoutMs, 5_000));
      }

      const seen = new Set<string>();
      const ranked: { place: Place; distM: number }[] = [];

      for (const place of candidates) {
        if (seen.has(place.id)) continue;
        seen.add(place.id);
        const proj = projectOnPolyline(place.location, geometry);
        if (proj.distanceM <= options.corridorM + 200) {
          ranked.push({ place, distM: proj.distanceM });
        }
      }

      ranked.sort((a, b) => a.distM - b.distM);
      const places = ranked.map((r) => r.place);
      if (places.length > 0) cache.set(key, places);
      return places.slice(0, options.max);
    },
  };
}
