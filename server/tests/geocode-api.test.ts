import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createMockProviders } from "../src/providers/mock.js";
import { HeuristicLlm } from "../src/agent/heuristic.js";

const app = createApp({ mock: true, providers: createMockProviders(), createLlm: () => new HeuristicLlm() });

describe("GET /api/geocode", () => {
  it("returns places for a query", async () => {
    const res = await app.request("/api/geocode?q=kampus&lat=-6.5971&lng=106.806");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { places: { id: string; name: string }[] };
    expect(body.places.length).toBeGreaterThan(0);
    expect(body.places[0]!.name.toLowerCase()).toContain("kampus");
  });

  it("works without a bias point", async () => {
    const res = await app.request("/api/geocode?q=stasiun");
    expect(res.status).toBe(200);
  });

  it.each([
    ["missing q", "/api/geocode"],
    ["empty q", "/api/geocode?q=%20%20"],
    ["one-char q", "/api/geocode?q=a"],
    ["too long q", `/api/geocode?q=${"x".repeat(121)}`],
    ["lat out of range", "/api/geocode?q=kampus&lat=91&lng=0"],
    ["lat without lng", "/api/geocode?q=kampus&lat=-6.5"],
    ["non-numeric lng", "/api/geocode?q=kampus&lat=-6.5&lng=abc"],
  ])("rejects %s with 400", async (_label, url) => {
    const res = await app.request(url);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "invalid_request" });
  });
});
