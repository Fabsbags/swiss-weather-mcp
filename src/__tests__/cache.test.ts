import { describe, it, expect, vi, beforeEach } from 'vitest'
import { cacheGet, cacheSet, TTL } from '../cache.js'

describe('cache', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('stores and retrieves values', () => {
    cacheSet('test-key', 'test-value', 60_000)
    expect(cacheGet<string>('test-key')).toBe('test-value')
  })

  it('returns undefined for missing keys', () => {
    expect(cacheGet('nonexistent')).toBeUndefined()
  })

  it('returns undefined for expired keys', () => {
    cacheSet('expired', 'value', 1)
    vi.advanceTimersByTime(10)
    expect(cacheGet('expired')).toBeUndefined()
  })

  it('has correct TTL constants', () => {
    expect(TTL.LOCATIONS).toBe(24 * 60 * 60 * 1000)
    expect(TTL.DAILY_FORECAST).toBe(60 * 60 * 1000)
    expect(TTL.HOURLY_FORECAST).toBe(60 * 60 * 1000)
    expect(TTL.CURRENT).toBe(10 * 60 * 1000)
    expect(TTL.OPENMETEO).toBe(60 * 60 * 1000)
  })
})
