import { describe, expect, it } from "vitest";
import {
  DEVICE_ID_STORAGE_KEY,
  generateUuidV4,
  getOrCreateDeviceId,
  isValidUuidV4,
  type DeviceStorage,
} from "@/api/device-id";

function createMemoryStorage(initial: Record<string, string> = {}): DeviceStorage {
  const map = new Map(Object.entries(initial));
  return {
    getItem: async (k) => map.get(k) ?? null,
    setItem: async (k, v) => {
      map.set(k, v);
    },
  };
}

describe("device-id", () => {
  it("generates valid RFC 4122 UUID v4 strings", () => {
    const a = generateUuidV4();
    const b = generateUuidV4();
    expect(isValidUuidV4(a)).toBe(true);
    expect(isValidUuidV4(b)).toBe(true);
    expect(a).not.toBe(b);
  });

  it("creates once and persists device id across subsequent calls", async () => {
    const storage = createMemoryStorage();
    const first = await getOrCreateDeviceId(storage);
    const second = await getOrCreateDeviceId(storage);

    expect(isValidUuidV4(first)).toBe(true);
    expect(second).toBe(first);
    expect(await storage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(first);
  });

  it("regenerates when stored value is invalid", async () => {
    const storage = createMemoryStorage({ [DEVICE_ID_STORAGE_KEY]: "not-a-uuid" });
    const id = await getOrCreateDeviceId(storage);
    expect(isValidUuidV4(id)).toBe(true);
    expect(id).not.toBe("not-a-uuid");
  });
});
