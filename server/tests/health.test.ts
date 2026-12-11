import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createMockProviders } from "../src/providers/mock.js";
import { HeuristicLlm } from "../src/agent/heuristic.js";

const providers = createMockProviders();

describe("GET /api/health", () => {
  it("reports mock mode", async () => {
    const app = createApp({ mock: true, providers, createLlm: () => new HeuristicLlm() });
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, mock: true });
  });

  it("reports live mode", async () => {
    const app = createApp({ mock: false, providers, createLlm: () => new HeuristicLlm() });
    const res = await app.request("/api/health");
    expect(await res.json()).toEqual({ ok: true, mock: false });
  });

  it("returns JSON 404 for unknown routes", async () => {
    const app = createApp({ mock: true, providers, createLlm: () => new HeuristicLlm() });
    const res = await app.request("/api/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });
});
