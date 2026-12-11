import type { LatLng } from "../domain/types.js";
import { fetchJsonWithTimeout, TtlCache } from "./cache.js";
import type { Weather, WeatherProvider } from "./types.js";

type OpenMeteoResponse = {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
  };
};

function describeWmoCode(code: number, precipMm: number): { summary: string; isRaining: boolean } {
  if (code === 0) return { summary: "Cerah", isRaining: false };
  if (code === 1 || code === 2) return { summary: "Cerah berawan", isRaining: false };
  if (code === 3) return { summary: "Berawan", isRaining: false };
  if (code === 45 || code === 48) return { summary: "Berkabut", isRaining: false };
  if (code >= 51 && code <= 57) return { summary: "Gerimis", isRaining: true };
  if (code >= 61 && code <= 63) return { summary: "Hujan ringan hingga sedang", isRaining: true };
  if (code >= 65 && code <= 67) return { summary: "Hujan lebat", isRaining: true };
  if (code >= 80 && code <= 82) return { summary: "Hujan lokal", isRaining: true };
  if (code >= 95 && code <= 99) return { summary: "Badai petir", isRaining: true };
  const isRaining = precipMm > 0.1;
  return { summary: isRaining ? "Hujan" : "Berawan", isRaining };
}

export function createOpenMeteoWeatherProvider(opts: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  cache?: TtlCache<Weather>;
} = {}): WeatherProvider {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const cache = opts.cache ?? new TtlCache<Weather>(5 * 60_000);

  return {
    async current(at: LatLng): Promise<Weather> {
      const key = `${at.lat.toFixed(2)},${at.lng.toFixed(2)}`;
      const cached = cache.get(key);
      if (cached) return cached;

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${at.lat.toFixed(4)}&longitude=${at.lng.toFixed(
        4,
      )}&current=temperature_2m,precipitation,weather_code`;

      try {
        const data = await fetchJsonWithTimeout<OpenMeteoResponse>(url, { method: "GET" }, timeoutMs, fetchImpl);
        const temperatureC = data.current?.temperature_2m ?? 28;
        const precipitationMm = data.current?.precipitation ?? 0;
        const weatherCode = data.current?.weather_code ?? 1;
        const desc = describeWmoCode(weatherCode, precipitationMm);
        const weather: Weather = {
          temperatureC,
          precipitationMm,
          weatherCode,
          isRaining: desc.isRaining || precipitationMm > 0.1,
          summary: desc.summary,
        };
        cache.set(key, weather);
        return weather;
      } catch (err) {
        console.warn("Open-Meteo unavailable, using neutral fallback weather:", err);
        return {
          temperatureC: 28,
          precipitationMm: 0,
          weatherCode: 1,
          isRaining: false,
          summary: "Data cuaca tidak tersedia",
        };
      }
    },
  };
}
