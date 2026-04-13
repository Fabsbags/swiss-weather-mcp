/**
 * Simple in-memory TTL cache with LRU eviction.
 * Same pattern as sbb-mcp/src/cache.ts.
 */

type CacheEntry<T> = {
  data: T
  expiresAt: number
}

const store = new Map<string, CacheEntry<unknown>>()

const MAX_ENTRIES = 10000

function evictExpired(): number {
  const now = Date.now()
  let evicted = 0
  for (const [key, entry] of store) {
    if (now >= entry.expiresAt) {
      store.delete(key)
      evicted++
    }
  }
  return evicted
}

function evictOldest(count: number) {
  let removed = 0
  for (const key of store.keys()) {
    if (removed >= count) break
    store.delete(key)
    removed++
  }
}

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key)
  if (!entry) return undefined
  if (Date.now() >= entry.expiresAt) {
    store.delete(key)
    return undefined
  }
  store.delete(key)
  store.set(key, entry)
  return entry.data as T
}

export function cacheSet<T>(key: string, data: T, ttlMs: number): void {
  if (store.size >= MAX_ENTRIES) {
    const evicted = evictExpired()
    if (evicted < MAX_ENTRIES * 0.1) {
      evictOldest(Math.floor(MAX_ENTRIES * 0.1))
    }
  }
  store.set(key, { data, expiresAt: Date.now() + ttlMs })
}

export function cacheClear(): void {
  store.clear()
}

export const TTL = {
  LOCATIONS: 24 * 60 * 60 * 1000,       // 24 hours — metadata rarely changes
  DAILY_FORECAST: 60 * 60 * 1000,       // 1 hour — MeteoSwiss updates hourly
  HOURLY_FORECAST: 60 * 60 * 1000,      // 1 hour
  CURRENT: 10 * 60 * 1000,              // 10 minutes — SMN updates every 10 min
  OPENMETEO: 60 * 60 * 1000,            // 1 hour
} as const
