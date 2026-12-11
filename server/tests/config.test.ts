import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("defaults to mock mode on localhost:8787", () => {
    expect(loadConfig({})).toEqual({
      port: 8787,
      host: "127.0.0.1",
      mock: true,
      devOpenProviders: false,
      trustedProxyHops: 1,
      llmBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
      llmModel: "gemini-2.5-flash",
    });
  });

  it("parses live mode, open dev flag, and custom settings", () => {
    expect(
      loadConfig({
        PORT: "3000",
        HOST: "0.0.0.0",
        MOCK_PROVIDERS: "0",
        DEV_OPEN_PROVIDERS: "1",
        TRUSTED_PROXY_HOPS: "2",
        DATA_DIR: "/tmp/albird-data",
        ORS_API_KEY: "ors-secret",
        LLM_API_KEY: "gem-secret",
      }),
    ).toEqual({
      port: 3000,
      host: "0.0.0.0",
      mock: false,
      devOpenProviders: true,
      trustedProxyHops: 2,
      dataDir: "/tmp/albird-data",
      orsApiKey: "ors-secret",
      llmBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
      llmApiKey: "gem-secret",
      llmModel: "gemini-2.5-flash",
    });
  });

  it("rejects an invalid port", () => {
    expect(() => loadConfig({ PORT: "abc" })).toThrow(/PORT/);
  });
});
