import { describe, it, expect, vi, beforeEach } from 'vitest'
import { resolveLocation, searchLocations, isSwissCoordinates } from '../api/locations.js'
import type { Location } from '../types.js'
import { cacheClear } from '../cache.js'

// Mock fetch globally
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

const SAMPLE_META_CSV = `point_type_id;point_id;point_name;point_name_short;point_altitude;lat;lon
2;6300;Zermatt;ZER;1608;46.0207;7.7491
2;8001;Zürich;ZUR;408;47.3769;8.5417
1;BER;Bern / Zollikofen;BER;552;46.9908;7.4637
3;JFJ;Jungfraujoch;JFJ;3580;46.5475;7.9853`

beforeEach(() => {
  vi.clearAllMocks()
  cacheClear()
})

describe('isSwissCoordinates', () => {
  it('returns true for Zurich', () => {
    expect(isSwissCoordinates(47.37, 8.54)).toBe(true)
  })

  it('returns false for Milan', () => {
    expect(isSwissCoordinates(45.46, 9.19)).toBe(false)
  })

  it('returns true for Geneva (SW corner)', () => {
    expect(isSwissCoordinates(46.20, 6.14)).toBe(true)
  })
})

describe('searchLocations', () => {
  it('finds location by name', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve(SAMPLE_META_CSV),
    })

    const results = await searchLocations('Zermatt')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].name).toBe('Zermatt')
    expect(results[0].pointId).toBe('6300')
    expect(results[0].type).toBe('plz')
  })

  it('finds location by ZIP code', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve(SAMPLE_META_CSV),
    })

    const results = await searchLocations('8001')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].name).toBe('Zürich')
  })

  it('returns empty for unknown location', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve(SAMPLE_META_CSV),
    })

    const results = await searchLocations('Domodossola')
    expect(results).toHaveLength(0)
  })
})

describe('resolveLocation', () => {
  it('resolves Swiss city name to location', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve(SAMPLE_META_CSV),
    })

    const loc = await resolveLocation('Zermatt')
    expect(loc).not.toBeNull()
    expect(loc!.name).toBe('Zermatt')
    expect(loc!.lat).toBeCloseTo(46.02, 1)
  })

  it('resolves comma-separated coordinates', async () => {
    const loc = await resolveLocation('46.02,7.75')
    expect(loc).not.toBeNull()
    expect(loc!.lat).toBeCloseTo(46.02, 1)
    expect(loc!.lon).toBeCloseTo(7.75, 1)
  })

  it('falls back to Open-Meteo geocoding for non-Swiss locations', async () => {
    // First call: Swiss metadata (no match)
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: () => Promise.resolve(SAMPLE_META_CSV),
    })
    // Second call: Open-Meteo geocoding
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        results: [{ name: 'Domodossola', latitude: 46.1167, longitude: 8.2917, elevation: 277, country: 'Italy' }],
      }),
    })

    const loc = await resolveLocation('Domodossola')
    expect(loc).not.toBeNull()
    expect(loc!.name).toBe('Domodossola')
    expect(loc!.lat).toBeCloseTo(46.12, 1)
  })
})
