import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("defaults to mock mode on localhost:8787", () => {
    expect(loadConfig({})).toEqual({ port: 8787, host: "127.0.0.1", mock: true });
  });

  it("parses live mode and custom port", () => {
    expect(loadConfig({ PORT: "3000", HOST: "0.0.0.0", MOCK_PROVIDERS: "0" })).toEqual({
      port: 3000,
      host: "0.0.0.0",
      mock: false,
    });
  });

  it("rejects an invalid port", () => {
    expect(() => loadConfig({ PORT: "abc" })).toThrow(/PORT/);
  });
});
