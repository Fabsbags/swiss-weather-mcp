/**
 * Library exports for swiss-weather-mcp.
 * Import these directly in sbb-mcp or SwissTrip — no MCP protocol involved.
 *
 * Usage:
 *   import { getWeatherSummary } from 'swiss-weather-mcp'
 *   const summary = await getWeatherSummary(46.02, 7.75, '2026-04-12')
 *   // -> "4-18 C, sunny, 0% rain"
 */

import type { WeatherData } from './types.js'
import { isSwissCoordinates } from './api/locations.js'
import { fetchDailyForecast } from './api/meteoswiss.js'
import { fetchOpenMeteoDailyForecast } from './api/openmeteo.js'
import { formatWeatherSummary } from './formatters.js'
import { searchLocations } from './api/locations.js'

export type { WeatherData, HourlyForecast, CurrentWeather, Location } from './types.js'

/** Get a one-liner weather summary by coordinates. For sbb-mcp integration. */
export async function getWeatherSummary(lat: number, lon: number, date: string): Promise<string | null> {
  try {
    const data = await getWeatherForecast(lat, lon, date)
    if (!data) return null
    return formatWeatherSummary(data)
  } catch {
    return null // Weather failure should never break train results
  }
}

/** Get structured weather data by coordinates. For SwissTrip integration. */
export async function getWeatherForecast(lat: number, lon: number, date: string): Promise<WeatherData | null> {
  // Check if coordinates are in Switzerland
  if (isSwissCoordinates(lat, lon)) {
    // Try to find the nearest Swiss location for MeteoSwiss
    // For lib calls we get raw coordinates, so we need nearest-point lookup
    const locations = await searchLocations(`${lat.toFixed(2)},${lon.toFixed(2)}`, 1)
    if (locations.length > 0) {
      const result = await fetchDailyForecast(locations[0], date)
      if (result) return result
    }
  }

  // Fallback to Open-Meteo
  return fetchOpenMeteoDailyForecast(lat, lon, date)
}

/** Get multi-day structured data. For SwissTrip trip itineraries. */
export async function getMultiDayForecast(lat: number, lon: number, startDate: string, days: number): Promise<WeatherData[]> {
  const results: WeatherData[] = []
  const start = new Date(startDate)

  for (let i = 0; i < days; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    const data = await getWeatherForecast(lat, lon, dateStr)
    if (data) results.push(data)
  }

  return results
}
