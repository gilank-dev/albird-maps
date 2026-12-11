import { describe, expect, it } from "vitest";
import { haversineM, projectOnPolyline, samplePolyline } from "../src/domain/geo.js";

describe("haversineM", () => {
  it("returns 0 for identical points", () => {
    expect(haversineM({ lat: -6.5, lng: 106.8 }, { lat: -6.5, lng: 106.8 })).toBe(0);
  });

  it("measures one degree of latitude as about 111.2 km", () => {
    const d = haversineM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(d).toBeGreaterThan(111_000);
    expect(d).toBeLessThan(111_400);
  });

  it("is symmetric", () => {
    const a = { lat: -6.595, lng: 106.806 };
    const b = { lat: -6.56, lng: 106.73 };
    expect(haversineM(a, b)).toBeCloseTo(haversineM(b, a), 6);
  });
});

describe("projectOnPolyline", () => {
  // Straight east-west line along the equator, about 1113 m long.
  const line: [number, number][] = [
    [0, 0],
    [0, 0.005],
    [0, 0.01],
  ];

  it("gives ~0 distance for a point on the line", () => {
    const p = projectOnPolyline({ lat: 0, lng: 0.0025 }, line);
    expect(p.distanceM).toBeLessThan(0.5);
    expect(p.alongM).toBeGreaterThan(270);
    expect(p.alongM).toBeLessThan(290);
    expect(p.segmentIndex).toBe(0);
  });

  it("measures perpendicular offset and along-distance on the second segment", () => {
    // ~100 m north of the line, three quarters along.
    const p = projectOnPolyline({ lat: 0.0009, lng: 0.0075 }, line);
    expect(p.distanceM).toBeGreaterThan(95);
    expect(p.distanceM).toBeLessThan(105);
    expect(p.alongM).toBeGreaterThan(820);
    expect(p.alongM).toBeLessThan(850);
    expect(p.segmentIndex).toBe(1);
  });

  it("clamps points beyond the end to the last vertex", () => {
    const p = projectOnPolyline({ lat: 0, lng: 0.02 }, line);
    expect(p.alongM).toBeGreaterThan(1100);
    expect(p.distanceM).toBeGreaterThan(1100);
  });

  it("handles zero-length segments", () => {
    const p = projectOnPolyline({ lat: 0, lng: 0 }, [
      [0, 0],
      [0, 0],
      [0, 0.01],
    ]);
    expect(p.distanceM).toBeLessThan(0.5);
  });

  it("rejects polylines shorter than 2 points", () => {
    expect(() => projectOnPolyline({ lat: 0, lng: 0 }, [[0, 0]])).toThrow();
  });
});

describe("samplePolyline", () => {
  const line = Array.from({ length: 101 }, (_, i) => i);

  it("returns the input unchanged when already small enough", () => {
    expect(samplePolyline([1, 2, 3], 5)).toEqual([1, 2, 3]);
  });

  it("thins to exactly max points and keeps endpoints", () => {
    const out = samplePolyline(line, 11);
    expect(out).toHaveLength(11);
    expect(out[0]).toBe(0);
    expect(out[10]).toBe(100);
    expect(out).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  });

  it("rejects max below 2", () => {
    expect(() => samplePolyline(line, 1)).toThrow();
  });
});
