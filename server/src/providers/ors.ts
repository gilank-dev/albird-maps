import type { LatLng, Mode, Place, RouteStep, RouteSummary } from "../domain/types.js";
import { fetchJsonWithTimeout, TtlCache } from "./cache.js";
import { fallbackRoute } from "./fallback.js";
import type { GeocodeProvider, RouteProvider } from "./types.js";

type OrsDirectionsGeoJson = {
  features?: Array<{
    geometry?: { coordinates?: [number, number][] };
    properties?: {
      summary?: { distance?: number; duration?: number };
      segments?: Array<{
        distance?: number;
        duration?: number;
        steps?: Array<{
          distance?: number;
          duration?: number;
          instruction?: string;
          name?: string;
          way_points?: [number, number];
        }>;
      }>;
    };
  }>;
};

type OrsGeocodeResponse = {
  features?: Array<{
    geometry?: { coordinates?: [number, number] };
    properties?: {
      id?: string;
      gid?: string;
      name?: string;
      label?: string;
      street?: string;
      locality?: string;
      region?: string;
      layer?: string;
    };
  }>;
};

function cacheCoordKey(pts: LatLng[], mode: Mode): string {
  return `${mode}:${pts.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(";")}`;
}

export function createOrsRouteProvider(
  apiKey: string,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number; cache?: TtlCache<RouteSummary> } = {},
): RouteProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const cache = opts.cache ?? new TtlCache<RouteSummary>(15 * 60_000);

  return {
    async route(waypoints: LatLng[], mode: Mode): Promise<RouteSummary> {
      if (waypoints.length < 2) throw new Error("route needs at least 2 waypoints");
      const key = cacheCoordKey(waypoints, mode);
      const cached = cache.get(key);
      if (cached) return cached;

      const url = `https://api.heigit.org/v2/directions/${mode}/geojson`;
      try {
        const data = await fetchJsonWithTimeout<OrsDirectionsGeoJson>(
          url,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: apiKey,
            },
            body: JSON.stringify({
              coordinates: waypoints.map((w) => [w.lng, w.lat]),
              instructions: true,
              language: "id",
            }),
          },
          timeoutMs,
          fetchImpl,
        );

        const feat = data.features?.[0];
        const coords = feat?.geometry?.coordinates;
        if (!coords || coords.length < 2) {
          return fallbackRoute(waypoints, mode);
        }

        const geometry: [number, number][] = coords.map(([lng, lat]) => [lat, lng]);
        const segments = feat.properties?.segments ?? [];
        const legDurationsS = segments.map((s) => s.duration ?? 0);
        const steps: RouteStep[] = [];

        for (const seg of segments) {
          for (const st of seg.steps ?? []) {
            const idx = st.way_points?.[0] ?? 0;
            const pt = geometry[Math.min(geometry.length - 1, Math.max(0, idx))]!;
            steps.push({
              instruction: st.instruction?.trim() || "Ikuti jalur",
              distanceM: st.distance ?? 0,
              durationS: st.duration ?? 0,
              ...(st.name && st.name !== "-" ? { name: st.name } : {}),
              location: { lat: pt[0], lng: pt[1] },
            });
          }
        }
        if (steps.length === 0) {
          const end = waypoints[waypoints.length - 1]!;
          steps.push({ instruction: "Ikuti rute ke tujuan", distanceM: feat.properties?.summary?.distance ?? 0, durationS: feat.properties?.summary?.duration ?? 0, location: waypoints[0]! });
          steps.push({ instruction: "Tiba di tujuan", distanceM: 0, durationS: 0, location: end });
        }

        const distanceM = feat.properties?.summary?.distance ?? 0;
        const durationS = feat.properties?.summary?.duration ?? legDurationsS.reduce((a, b) => a + b, 0);
        const summary: RouteSummary = {
          distanceM,
          durationS,
          geometry,
          steps,
          legDurationsS,
          source: "ors",
        };
        cache.set(key, summary);
        return summary;
      } catch (err) {
        console.warn("ORS directions failed, using fallbackRoute:", err);
        return fallbackRoute(waypoints, mode);
      }
    },
  };
}

export function createOrsGeocodeProvider(
  apiKey: string,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number; cache?: TtlCache<Place[]> } = {},
): GeocodeProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const cache = opts.cache ?? new TtlCache<Place[]>(15 * 60_000);

  return {
    async search(query: string, near?: LatLng): Promise<Place[]> {
      const q = query.trim();
      const key = `${q.toLowerCase()}:${near ? `${near.lat.toFixed(2)},${near.lng.toFixed(2)}` : "any"}`;
      const cached = cache.get(key);
      if (cached) return cached;

      const params = new URLSearchParams({
        api_key: apiKey,
        text: q,
        size: "6",
      });
      if (near) {
        params.set("focus.point.lat", String(near.lat));
        params.set("focus.point.lon", String(near.lng));
      }

      try {
        const data = await fetchJsonWithTimeout<OrsGeocodeResponse>(
          `https://api.heigit.org/geocode/search?${params.toString()}`,
          { method: "GET" },
          timeoutMs,
          fetchImpl,
        );

        const places: Place[] = [];
        for (const f of data.features ?? []) {
          const coords = f.geometry?.coordinates;
          const props = f.properties;
          if (!coords || !props?.name) continue;
          const addrParts = [props.street, props.locality, props.region].filter(Boolean);
          const resolvedAddress = addrParts.length > 0 ? addrParts.join(", ") : props.label;
          places.push({
            id: `ors-${props.gid || props.id || `${coords[1].toFixed(5)}-${coords[0].toFixed(5)}`}`,
            name: props.name,
            category: props.layer || "place",
            location: { lat: coords[1], lng: coords[0] },
            ...(resolvedAddress ? { address: resolvedAddress } : {}),
          });
        }
        cache.set(key, places);
        return places;
      } catch (err) {
        console.warn("ORS geocode failed:", err);
        return [];
      }
    },
  };
}
