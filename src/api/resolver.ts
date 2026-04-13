import type { WeatherData, HourlyForecast, CurrentWeather } from '../types.js'
import { resolveLocation, isSwissCoordinates } from './locations.js'
import { fetchDailyForecast, fetchHourlyForecast, fetchCurrentConditions } from './meteoswiss.js'
import { fetchOpenMeteoDailyForecast, fetchOpenMeteoHourlyForecast, fetchOpenMeteoCurrentWeather } from './openmeteo.js'

/**
 * Get daily weather for any location. Routes to MeteoSwiss for Swiss locations,
 * Open-Meteo for everywhere else. Transparent to caller.
 */
export async function getWeather(location: string, date: string): Promise<WeatherData | null> {
  const loc = await resolveLocation(location)
  if (!loc) return null

  // Swiss location with pointId -> MeteoSwiss
  if (loc.pointId && isSwissCoordinates(loc.lat, loc.lon)) {
    return fetchDailyForecast(loc, date)
  }

  // Non-Swiss or no pointId -> Open-Meteo
  return fetchOpenMeteoDailyForecast(loc.lat, loc.lon, date)
}

/** Get hourly weather for any location */
export async function getHourlyWeather(location: string, date: string): Promise<HourlyForecast[]> {
  const loc = await resolveLocation(location)
  if (!loc) return []

  if (loc.pointId && isSwissCoordinates(loc.lat, loc.lon)) {
    return fetchHourlyForecast(loc, date)
  }

  return fetchOpenMeteoHourlyForecast(loc.lat, loc.lon, date)
}

/** Get current conditions for any location */
export async function getCurrentWeather(location: string): Promise<CurrentWeather | null> {
  const loc = await resolveLocation(location)
  if (!loc) return null

  // For Swiss stations, try MeteoSwiss first
  if (loc.type === 'station' && isSwissCoordinates(loc.lat, loc.lon)) {
    const conditions = await fetchCurrentConditions(loc)
    if (conditions) return conditions
  }

  // Fallback to Open-Meteo for non-station Swiss locations and all non-Swiss
  return fetchOpenMeteoCurrentWeather(loc.lat, loc.lon)
}

/** Get multi-day forecast for any location */
export async function getMultiDayWeather(location: string, startDate: string, days: number): Promise<WeatherData[]> {
  const loc = await resolveLocation(location)
  if (!loc) return []

  const results: WeatherData[] = []
  const start = new Date(startDate)

  for (let i = 0; i < days; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]

    const data = loc.pointId && isSwissCoordinates(loc.lat, loc.lon)
      ? await fetchDailyForecast(loc, dateStr)
      : await fetchOpenMeteoDailyForecast(loc.lat, loc.lon, dateStr)

    if (data) results.push(data)
  }

  return results
}

/** Get weather at two locations for travel comparison */
export async function getTravelWeather(from: string, to: string, date: string): Promise<{ from: WeatherData | null; to: WeatherData | null; fromName: string; toName: string }> {
  const [fromLoc, toLoc] = await Promise.all([resolveLocation(from), resolveLocation(to)])

  const [fromWeather, toWeather] = await Promise.all([
    fromLoc
      ? (fromLoc.pointId && isSwissCoordinates(fromLoc.lat, fromLoc.lon)
          ? fetchDailyForecast(fromLoc, date)
          : fetchOpenMeteoDailyForecast(fromLoc.lat, fromLoc.lon, date))
      : null,
    toLoc
      ? (toLoc.pointId && isSwissCoordinates(toLoc.lat, toLoc.lon)
          ? fetchDailyForecast(toLoc, date)
          : fetchOpenMeteoDailyForecast(toLoc.lat, toLoc.lon, date))
      : null,
  ])

  return {
    from: fromWeather,
    to: toWeather,
    fromName: fromLoc?.name ?? from,
    toName: toLoc?.name ?? to,
  }
}
