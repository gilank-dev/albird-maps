import { describe, expect, it } from "vitest";
import { OpenAiCompatibleLlm } from "../src/agent/openai-llm.js";
import { createOpenGeocodeProvider, createOsrmRouteProvider } from "../src/providers/open-dev.js";
import { createOrsGeocodeProvider, createOrsRouteProvider } from "../src/providers/ors.js";
import { createOverpassPlacesProvider } from "../src/providers/overpass.js";
import { createOpenMeteoWeatherProvider } from "../src/providers/weather.js";

describe("OpenAiCompatibleLlm", () => {
  it("echoes opaque extra_content thought signatures across turns and strips $schema", async () => {
    const capturedBodies: any[] = [];
    let turn = 0;
    const fakeFetch: typeof fetch = async (_url, init) => {
      capturedBodies.push(JSON.parse(String(init?.body)));
      turn += 1;
      if (turn === 1) {
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: null,
                  tool_calls: [
                    {
                      id: "call_1",
                      type: "function",
                      function: { name: "get_base_route", arguments: "{}" },
                      extra_content: { google: { thought_signature: "sig-xyz-123" } },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: "Done", tool_calls: [] } }] }), { status: 200 });
    };

    const client = new OpenAiCompatibleLlm({
      primary: { baseUrl: "https://example.test/openai/", apiKey: "k1", model: "gemini-test" },
      fetchImpl: fakeFetch,
    });

    const r1 = await client.complete(
      [{ role: "user", content: "Plan trip" }],
      [{ name: "get_base_route", description: "Base", parameters: { $schema: "https://json-schema.org/draft/2020-12/schema", type: "object", additionalProperties: false, properties: {} } }],
    );
    expect(capturedBodies[0].tools[0].function.parameters).toEqual({ type: "object", properties: {} });
    expect(r1.toolCalls[0]?.providerMeta).toEqual({ extra_content: { google: { thought_signature: "sig-xyz-123" } } });

    await client.complete(
      [
        { role: "user", content: "Plan trip" },
        { role: "assistant", toolCalls: r1.toolCalls },
        { role: "tool", toolCallId: "call_1", name: "get_base_route", content: "{}" },
      ],
      [],
    );
    expect(capturedBodies[1].messages[1].tool_calls[0].extra_content).toEqual({
      google: { thought_signature: "sig-xyz-123" },
    });
  });

  it("falls back only on initial call failure and stays pinned afterwards", async () => {
    const hitUrls: string[] = [];
    const fakeFetch: typeof fetch = async (url) => {
      const s = String(url);
      hitUrls.push(s);
      if (s.includes("primary")) {
        return new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: 503 });
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: "ok", tool_calls: [] } }] }), { status: 200 });
    };

    const client = new OpenAiCompatibleLlm({
      primary: { baseUrl: "https://primary.test/v1", apiKey: "k1", model: "m1" },
      fallback: { baseUrl: "https://backup.test/v1", apiKey: "k2", model: "m2" },
      fetchImpl: fakeFetch,
    });

    await client.complete([{ role: "user", content: "hi" }], []);
    await client.complete([{ role: "user", content: "turn 2" }], []);
    expect(hitUrls.at(-1)).toContain("backup.test");
    expect(hitUrls.filter((u) => u.includes("primary.test"))).toHaveLength(2); // 1 attempt + 1 retry
  });
});

describe("Live/Open-data providers (fixture contracts)", () => {
  it("parses ORS directions & geocode and degrades cleanly to fallback on error", async () => {
    const fakeFetch: typeof fetch = async (url) => {
      if (String(url).includes("directions")) {
        return new Response(
          JSON.stringify({
            features: [
              {
                geometry: { coordinates: [[106.8, -6.59], [106.79, -6.58], [106.73, -6.56]] },
                properties: {
                  summary: { distance: 9200, duration: 1080 },
                  segments: [{ duration: 1080, steps: [{ distance: 9200, duration: 1080, instruction: "Lurus ke Jl. Dramaga", name: "Jl. Dramaga", way_points: [0, 2] }] }],
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          features: [{ geometry: { coordinates: [106.7263, -6.5594] }, properties: { gid: "1", name: "Kampus IPB Dramaga", region: "Jawa Barat" } }],
        }),
        { status: 200 },
      );
    };

    const route = await createOrsRouteProvider("key", { fetchImpl: fakeFetch }).route(
      [{ lat: -6.59, lng: 106.8 }, { lat: -6.56, lng: 106.73 }],
      "driving-car",
    );
    expect(route.source).toBe("ors");
    expect(route.geometry[0]).toEqual([-6.59, 106.8]);
    expect(route.steps[0]?.instruction).toBe("Lurus ke Jl. Dramaga");

    const places = await createOrsGeocodeProvider("key", { fetchImpl: fakeFetch }).search("IPB");
    expect(places[0]?.name).toBe("Kampus IPB Dramaga");

    const brokenFetch: typeof fetch = async () => new Response("err", { status: 500 });
    const fb = await createOrsRouteProvider("key", { fetchImpl: brokenFetch }).route(
      [{ lat: -6.59, lng: 106.8 }, { lat: -6.56, lng: 106.73 }],
      "driving-car",
    );
    expect(fb.source).toBe("fallback");
  });

  it("parses OSRM directions, Photon geocode, Overpass mirror fallback, and Open-Meteo", async () => {
    const osrmFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 8400,
              duration: 960,
              geometry: { coordinates: [[106.79, -6.59], [106.73, -6.56]] },
              legs: [
                {
                  duration: 960,
                  steps: [
                    { distance: 8400, duration: 960, name: "Jl. Raya Dramaga", maneuver: { type: "turn", modifier: "left", location: [106.79, -6.59] } },
                    { distance: 0, duration: 0, maneuver: { type: "arrive", location: [106.73, -6.56] } },
                  ],
                },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    const osrm = await createOsrmRouteProvider({ fetchImpl: osrmFetch }).route(
      [{ lat: -6.59, lng: 106.79 }, { lat: -6.56, lng: 106.73 }],
      "driving-car",
    );
    expect(osrm.source).toBe("osrm");
    expect(osrm.steps[0]?.instruction).toContain("Belok kiri ke Jl. Raya Dramaga");

    const photonFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          features: [
            {
              geometry: { coordinates: [106.7263, -6.5594] },
              properties: { osm_type: "W", osm_id: 42, name: "IPB Dramaga", city: "Bogor", state: "Jawa Barat" },
            },
          ],
        }),
        { status: 200 },
      );
    const geo = await createOpenGeocodeProvider({ fetchImpl: photonFetch }).search("IPB");
    expect(geo[0]?.address).toContain("Bogor");

    const overpassFetch: typeof fetch = async (url) => {
      if (String(url).includes("overpass-api.de")) return new Response("busy", { status: 429 });
      return new Response(
        JSON.stringify({
          elements: [
            {
              type: "node",
              id: 777,
              lat: -6.575,
              lon: 106.76,
              tags: { name: "SPBU Pertamina 34.166", "addr:street": "Jl. Raya Dramaga", opening_hours: "24/7" },
            },
          ],
        }),
        { status: 200 },
      );
    };
    const pois = await createOverpassPlacesProvider({ fetchImpl: overpassFetch }).alongRoute(
      [[-6.59, 106.79], [-6.56, 106.73]],
      "fuel",
      { corridorM: 400, max: 5 },
    );
    expect(pois[0]?.name).toBe("SPBU Pertamina 34.166");
    expect(pois[0]?.openingHours).toBe("24/7");

    const meteoFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ current: { temperature_2m: 25.4, precipitation: 2.1, weather_code: 63 } }), { status: 200 });
    const weather = await createOpenMeteoWeatherProvider({ fetchImpl: meteoFetch }).current({ lat: -6.58, lng: 106.76 });
    expect(weather.isRaining).toBe(true);
    expect(weather.summary).toContain("Hujan");
  });

  it("falls back to real Photon OSM osm_tag POI lookup when Overpass mirrors fail", async () => {
    const fallbackFetch: typeof fetch = async (url) => {
      const s = String(url);
      if (s.includes("overpass") || s.includes("maps.mail.ru")) {
        return new Response("upstream error", { status: 502 });
      }
      return new Response(
        JSON.stringify({
          features: [
            {
              geometry: { coordinates: [106.76, -6.575] },
              properties: { osm_type: "N", osm_id: 901, name: "SPBU Pertamina 34-166", street: "Jl. Raya Dramaga", city: "Bogor" },
            },
          ],
        }),
        { status: 200 },
      );
    };

    const pois = await createOverpassPlacesProvider({ fetchImpl: fallbackFetch }).alongRoute(
      [[-6.59, 106.79], [-6.56, 106.73]],
      "fuel",
      { corridorM: 400, max: 5 },
    );
    expect(pois).toHaveLength(1);
    expect(pois[0]?.name).toBe("SPBU Pertamina 34-166");
    expect(pois[0]?.openingHours).toBeUndefined();
  });
});
