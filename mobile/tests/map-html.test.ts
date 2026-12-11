import { describe, expect, it } from "vitest";
import { buildAlbirdMapHtml, OPENFREEMAP_STYLE_URL } from "@/map/html";

describe("map-html", () => {
  it("bundles local MapLibre JS/CSS without external CDN scripts", () => {
    const html = buildAlbirdMapHtml();
    expect(html).toContain(OPENFREEMAP_STYLE_URL);
    expect(html).toContain("maplibregl");
    expect(html).not.toMatch(/https?:\/\/[^"'\s]*(?:unpkg|jsdelivr|cdnjs)/i);
  });

  it("exposes setRoutes, setPins, and setUserPosition handlers via __albirdReceive", () => {
    const html = buildAlbirdMapHtml();
    expect(html).toContain("window.__albirdReceive");
    expect(html).toContain("setRoutes");
    expect(html).toContain("setPins");
    expect(html).toContain("setUserPosition");
  });
});
