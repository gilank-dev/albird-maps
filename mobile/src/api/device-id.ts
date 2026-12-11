import AsyncStorage from "@react-native-async-storage/async-storage";

export const DEVICE_ID_STORAGE_KEY = "albird:device_id";
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type DeviceStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

let cachedDeviceId: string | null = null;

/** Generates an RFC 4122 UUID v4 string without requiring native crypto polyfills. */
export function generateUuidV4(): string {
  const bytes = new Uint8Array(16);
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function isValidUuidV4(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_V4_RE.test(value);
}

/** Clears the in-memory cache (for unit tests). */
export function resetCachedDeviceId(): void {
  cachedDeviceId = null;
}

/**
 * Returns a persistent UUID v4 device identifier for X-Device-Id (SPEC section 5).
 * Created once per app install and reused across planning requests.
 */
export async function getOrCreateDeviceId(storage: DeviceStorage = AsyncStorage): Promise<string> {
  if (cachedDeviceId && storage === AsyncStorage) {
    return cachedDeviceId;
  }

  try {
    const existing = await storage.getItem(DEVICE_ID_STORAGE_KEY);
    if (isValidUuidV4(existing)) {
      if (storage === AsyncStorage) cachedDeviceId = existing;
      return existing;
    }
  } catch {
    // Fall back to generating a fresh ID if storage read fails.
  }

  const next = generateUuidV4();
  if (storage === AsyncStorage) cachedDeviceId = next;
  try {
    await storage.setItem(DEVICE_ID_STORAGE_KEY, next);
  } catch {
    // Keep operating with the in-memory ID even if storage write is unavailable.
  }
  return next;
}
