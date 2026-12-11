type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

/** Bounded in-memory TTL cache for external geo/route/weather responses. */
export class TtlCache<T> {
  private readonly items = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly defaultTtlMs = 15 * 60_000,
    private readonly maxEntries = 500,
    private readonly now: () => number = Date.now,
  ) {}

  get(key: string): T | undefined {
    const entry = this.items.get(key);
    if (!entry) return undefined;
    if (this.now() >= entry.expiresAt) {
      this.items.delete(key);
      return undefined;
    }
    // Refresh insertion order for lightweight LRU eviction.
    this.items.delete(key);
    this.items.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    const expiresAt = this.now() + ttlMs;
    if (this.items.has(key)) this.items.delete(key);
    while (this.items.size >= this.maxEntries) {
      const oldestKey = this.items.keys().next().value;
      if (oldestKey === undefined) break;
      this.items.delete(oldestKey);
    }
    this.items.set(key, { value, expiresAt });
  }
}

export async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit,
  timeoutMs = 8_000,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Request timeout (${timeoutMs} ms)`)), timeoutMs);
  try {
    const res = await fetchImpl(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
