import type { LatLng, Mode, Place, RouteStep, RouteSummary } from "../domain/types.js";
import { fetchJsonWithTimeout, TtlCache } from "./cache.js";
import { fallbackRoute } from "./fallback.js";
import type { GeocodeProvider, RouteProvider } from "./types.js";

const OSRM_PROFILE: Record<Mode, string> = {
  "driving-car": "driving",
  "cycling-regular": "cycling",
  "foot-walking": "foot",
};

type OsrmResponse = {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: { coordinates?: [number, number][] };
    legs?: Array<{
      duration: number;
      steps?: Array<{
        distance: number;
        duration: number;
        name?: string;
        maneuver?: {
          type?: string;
          modifier?: string;
          location?: [number, number];
        };
      }>;
    }>;
  }>;
};

type PhotonResponse = {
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
      state?: string;
      country?: string;
      osm_value?: string;
    };
  }>;
};

type NominatimItem = {
  place_id: number;
  osm_type?: string;
  osm_id?: number;
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  type?: string;
  address?: {
    road?: string;
    suburb?: string;
    city?: string;
    town?: string;
    county?: string;
    state?: string;
  };
};

function translateModifier(mod?: string): string {
  switch (mod) {
    case "left":
      return "kiri";
    case "slight left":
      return "serong kiri";
    case "sharp left":
      return "tajam ke kiri";
    case "right":
      return "kanan";
    case "slight right":
      return "serong kanan";
    case "sharp right":
      return "tajam ke kanan";
    case "uturn":
      return "putar balik";
    case "straight":
      return "lurus";
    default:
      return "";
  }
}

function formatOsrmInstruction(type?: string, modifier?: string, roadName?: string, isFinalLeg = true): string {
  const street = roadName?.trim();
  const suffix = street ? ` ke ${street}` : "";
  const mod = translateModifier(modifier);

  switch (type) {
    case "depart":
      return street ? `Berangkat ikuti ${street}` : "Mulai perjalanan ikuti jalur";
    case "arrive":
      return isFinalLeg ? "Tiba di tujuan" : "Tiba di titik singgah";
    case "roundabout":
    case "rotary":
      return street ? `Masuk bundaran lalu keluar ke ${street}` : "Masuk bundaran lalu lanjutkan perjalanan";
    case "fork":
      return mod ? `Ambil jalur ${mod}${suffix}` : `Ikuti persimpangan${suffix}`;
    case "merge":
      return street ? `Gabung ke ${street}` : "Gabung ke jalur utama";
    case "turn":
    case "end of road":
    case "on ramp":
    case "off ramp":
      if (modifier === "uturn") return street ? `Putar balik menuju ${street}` : "Putar balik";
      return mod ? `Belok ${mod}${suffix}` : `Belok${suffix}`;
    case "new name":
    case "continue":
    default:
      return street ? `Lurus di ${street}` : "Lurus ikuti jalan";
  }
}

export function createOsrmRouteProvider(opts: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  cache?: TtlCache<RouteSummary>;
} = {}): RouteProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const cache = opts.cache ?? new TtlCache<RouteSummary>(15 * 60_000);

  return {
    async route(waypoints: LatLng[], mode: Mode): Promise<RouteSummary> {
      if (waypoints.length < 2) throw new Error("route needs at least 2 waypoints");
      const key = `${mode}:${waypoints.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(";")}`;
      const cached = cache.get(key);
      if (cached) return cached;

      const profile = OSRM_PROFILE[mode];
      const coords = waypoints.map((w) => `${w.lng.toFixed(6)},${w.lat.toFixed(6)}`).join(";");
      const url = `https://router.project-osrm.org/route/v1/${profile}/${coords}?overview=full&geometries=geojson&steps=true`;

      try {
        const data = await fetchJsonWithTimeout<OsrmResponse>(url, { method: "GET" }, timeoutMs, fetchImpl);
        const route = data.routes?.[0];
        const rawCoords = route?.geometry?.coordinates;
        if (data.code !== "Ok" || !route || !rawCoords || rawCoords.length < 2) {
          return fallbackRoute(waypoints, mode);
        }

        const geometry: [number, number][] = rawCoords.map(([lng, lat]) => [lat, lng]);
        const legs = route.legs ?? [];
        const legDurationsS = legs.map((l) => l.duration);
        const steps: RouteStep[] = [];

        legs.forEach((leg, legIdx) => {
          const isFinalLeg = legIdx === legs.length - 1;
          for (const st of leg.steps ?? []) {
            const loc = st.maneuver?.location;
            const lat = loc ? loc[1] : waypoints[legIdx]!.lat;
            const lng = loc ? loc[0] : waypoints[legIdx]!.lng;
            const road = st.name?.trim();
            steps.push({
              instruction: formatOsrmInstruction(st.maneuver?.type, st.maneuver?.modifier, road, isFinalLeg),
              distanceM: st.distance,
              durationS: st.duration,
              ...(road ? { name: road } : {}),
              location: { lat, lng },
            });
          }
        });

        const summary: RouteSummary = {
          distanceM: route.distance,
          durationS: route.duration,
          geometry,
          steps,
          legDurationsS,
          source: "osrm",
        };
        cache.set(key, summary);
        return summary;
      } catch (err) {
        console.warn("OSRM route unavailable, using fallbackRoute:", err);
        return fallbackRoute(waypoints, mode);
      }
    },
  };
}

export function createOpenGeocodeProvider(opts: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  cache?: TtlCache<Place[]>;
} = {}): GeocodeProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const cache = opts.cache ?? new TtlCache<Place[]>(15 * 60_000);

  return {
    async search(query: string, near?: LatLng): Promise<Place[]> {
      const q = query.trim();
      const key = `${q.toLowerCase()}:${near ? `${near.lat.toFixed(2)},${near.lng.toFixed(2)}` : "any"}`;
      const cached = cache.get(key);
      if (cached) return cached;

      // Primary: Photon (fast, permissive, supports location bias)
      const photonParams = new URLSearchParams({ q, limit: "6", lang: "default" });
      if (near) {
        photonParams.set("lat", near.lat.toFixed(5));
        photonParams.set("lon", near.lng.toFixed(5));
      }

      try {
        const data = await fetchJsonWithTimeout<PhotonResponse>(
          `https://photon.komoot.io/api?${photonParams.toString()}`,
          { method: "GET", headers: { "user-agent": "AlbirdMaps/0.1 (TechLeague2026)" } },
          timeoutMs,
          fetchImpl,
        );
        const places: Place[] = [];
        for (const f of data.features ?? []) {
          const coords = f.geometry?.coordinates;
          const p = f.properties;
          if (!coords || !p) continue;
          const name = p.name?.trim() || p.street?.trim();
          if (!name) continue;
          const streetLine = p.street ? (p.housenumber ? `${p.street} ${p.housenumber}` : p.street) : undefined;
          const address = [streetLine, p.district, p.city || p.county, p.state].filter(Boolean).join(", ");
          places.push({
            id: `osm-${p.osm_type ?? "n"}-${p.osm_id ?? places.length}`,
            name,
            category: p.osm_value || "place",
            location: { lat: coords[1], lng: coords[0] },
            ...(address ? { address } : {}),
          });
        }
        if (places.length > 0) {
          cache.set(key, places);
          return places;
        }
      } catch (err) {
        console.warn("Photon geocode failed, trying Nominatim:", err);
      }

      // Secondary: Nominatim (structured OSM search fallback)
      const nomParams = new URLSearchParams({
        format: "jsonv2",
        q,
        limit: "6",
        addressdetails: "1",
        "accept-language": "id,en",
      });
      if (near) {
        const delta = 0.25;
        nomParams.set(
          "viewbox",
          `${(near.lng - delta).toFixed(4)},${(near.lat + delta).toFixed(4)},${(near.lng + delta).toFixed(4)},${(near.lat - delta).toFixed(4)}`,
        );
      }

      try {
        const items = await fetchJsonWithTimeout<NominatimItem[]>(
          `https://nominatim.openstreetmap.org/search?${nomParams.toString()}`,
          { method: "GET", headers: { "user-agent": "AlbirdMaps/0.1 (TechLeague2026)" } },
          timeoutMs,
          fetchImpl,
        );
        const places: Place[] = [];
        for (const item of items) {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          const addr = [item.address?.road, item.address?.suburb, item.address?.city || item.address?.town || item.address?.county, item.address?.state]
            .filter(Boolean)
            .join(", ");
          const resolvedAddress = addr || item.display_name;
          const name = item.name?.trim() || item.display_name?.split(",")[0]?.trim() || q;
          places.push({
            id: `osm-${item.osm_type ?? "n"}-${item.osm_id ?? item.place_id}`,
            name,
            category: item.type || "place",
            location: { lat, lng },
            ...(resolvedAddress ? { address: resolvedAddress } : {}),
          });
        }

        if (places.length > 0) cache.set(key, places);
        return places;
      } catch (err) {
        console.warn("Nominatim geocode failed:", err);
        return [];
      }
    },
  };
}
