import type { Location } from '../types.js'
import { cacheGet, cacheSet, TTL } from '../cache.js'

const METEOSWISS_META_URL = 'https://data.geo.admin.ch/ch.meteoschweiz.ogd-local-forecasting/ogd-local-forecasting_meta_point.csv'
const OPENMETEO_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'

// Swiss bounding box (generous)
const CH_LAT_MIN = 45.8
const CH_LAT_MAX = 47.9
const CH_LON_MIN = 5.9
const CH_LON_MAX = 10.5

export function isSwissCoordinates(lat: number, lon: number): boolean {
  return lat >= CH_LAT_MIN && lat <= CH_LAT_MAX && lon >= CH_LON_MIN && lon <= CH_LON_MAX
}

/** Load and cache Swiss location metadata from MeteoSwiss */
async function loadSwissLocations(): Promise<Location[]> {
  const cached = cacheGet<Location[]>('swiss-locations')
  if (cached) return cached

  const res = await fetch(METEOSWISS_META_URL)
  if (!res.ok) throw new Error(`Failed to fetch MeteoSwiss locations: ${res.status}`)

  const text = await res.text()
  const lines = text.split('\n').filter(l => l.trim())
  const locations: Location[] = []

  // Skip header row
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(';')
    if (parts.length < 7) continue

    const pointTypeId = parseInt(parts[0])
    const typeMap: Record<number, Location['type']> = { 1: 'station', 2: 'plz', 3: 'mountain' }

    locations.push({
      pointTypeId,
      pointId: parts[1].trim(),
      name: parts[2].trim(),
      altitude: parseFloat(parts[4]) || 0,
      lat: parseFloat(parts[5]),
      lon: parseFloat(parts[6]),
      type: typeMap[pointTypeId] || 'plz',
    })
  }

  cacheSet('swiss-locations', locations, TTL.LOCATIONS)
  return locations
}

/** Search Swiss locations by name or ZIP */
export async function searchLocations(query: string, limit = 10): Promise<Location[]> {
  const locations = await loadSwissLocations()
  const q = query.toLowerCase().trim()

  // Exact ZIP match
  const zipMatch = locations.filter(l => l.pointId === q && l.type === 'plz')
  if (zipMatch.length > 0) return zipMatch.slice(0, limit)

  // Name search (case-insensitive, starts-with preferred)
  const startsWith = locations.filter(l => l.name.toLowerCase().startsWith(q))
  if (startsWith.length > 0) return startsWith.slice(0, limit)

  const contains = locations.filter(l => l.name.toLowerCase().includes(q))
  return contains.slice(0, limit)
}

/** Geocode a non-Swiss location using Open-Meteo */
async function geocodeOpenMeteo(query: string): Promise<Location | null> {
  const url = `${OPENMETEO_GEOCODING_URL}?name=${encodeURIComponent(query)}&count=1`
  const res = await fetch(url)
  if (!res.ok) return null

  const data = await res.json() as { results?: Array<{ name: string; latitude: number; longitude: number; elevation?: number; country?: string }> }
  if (!data.results || data.results.length === 0) return null

  const r = data.results[0]
  return {
    name: r.name,
    lat: r.latitude,
    lon: r.longitude,
    altitude: r.elevation || 0,
    type: 'plz',
    pointId: '',
    pointTypeId: 0,
  }
}

/**
 * Resolve any location string to coordinates.
 * Tries: comma-separated coords -> Swiss metadata -> Open-Meteo geocoding
 */
export async function resolveLocation(query: string): Promise<Location | null> {
  // Try "lat,lon" format
  const coordMatch = query.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/)
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1])
    const lon = parseFloat(coordMatch[2])
    return {
      name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      lat,
      lon,
      altitude: 0,
      type: 'plz',
      pointId: '',
      pointTypeId: 0,
    }
  }

  // Try Swiss locations
  const swissResults = await searchLocations(query, 1)
  if (swissResults.length > 0) return swissResults[0]

  // Fall back to Open-Meteo geocoding
  return geocodeOpenMeteo(query)
}
