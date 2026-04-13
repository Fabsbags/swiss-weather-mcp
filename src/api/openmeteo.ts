import type { WeatherData, HourlyForecast, CurrentWeather } from '../types.js'
import { WMO_SYMBOLS, windDirFromDegrees } from '../types.js'
import { cacheGet, cacheSet, TTL } from '../cache.js'

const BASE_URL = 'https://api.open-meteo.com/v1/forecast'

/** Fetch daily forecast from Open-Meteo for any worldwide location */
export async function fetchOpenMeteoDailyForecast(lat: number, lon: number, date: string): Promise<WeatherData | null> {
  const cacheKey = `openmeteo:daily:${lat}:${lon}`
  let data = cacheGet<OpenMeteoDailyResponse>(cacheKey)

  if (!data) {
    const url = `${BASE_URL}?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,wind_speed_10m_max,wind_direction_10m_dominant&timezone=Europe/Zurich&forecast_days=16`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Open-Meteo fetch failed: ${res.status}`)
    data = await res.json() as OpenMeteoDailyResponse
    cacheSet(cacheKey, data, TTL.OPENMETEO)
  }

  const idx = data.daily.time.indexOf(date)
  if (idx === -1) return null

  return {
    tempMax: data.daily.temperature_2m_max[idx],
    tempMin: data.daily.temperature_2m_min[idx],
    precipProb: data.daily.precipitation_probability_max[idx],
    symbol: WMO_SYMBOLS[data.daily.weather_code[idx]] || 'unknown',
    windSpeed: data.daily.wind_speed_10m_max[idx],
    windDir: windDirFromDegrees(data.daily.wind_direction_10m_dominant[idx]),
  }
}

/** Fetch hourly forecast from Open-Meteo */
export async function fetchOpenMeteoHourlyForecast(lat: number, lon: number, date: string): Promise<HourlyForecast[]> {
  const cacheKey = `openmeteo:hourly:${lat}:${lon}`
  let data = cacheGet<OpenMeteoHourlyResponse>(cacheKey)

  if (!data) {
    const url = `${BASE_URL}?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation,wind_speed_10m,wind_direction_10m,cloud_cover,sunshine_duration&timezone=Europe/Zurich&forecast_days=16`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Open-Meteo hourly fetch failed: ${res.status}`)
    data = await res.json() as OpenMeteoHourlyResponse
    cacheSet(cacheKey, data, TTL.OPENMETEO)
  }

  const hours: HourlyForecast[] = []
  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0')
    const timeKey = `${date}T${hh}:00`
    const idx = data.hourly.time.indexOf(timeKey)
    if (idx === -1) continue

    hours.push({
      hour: `${hh}:00`,
      temp: data.hourly.temperature_2m[idx],
      precip: data.hourly.precipitation[idx],
      windSpeed: data.hourly.wind_speed_10m[idx],
      windDir: windDirFromDegrees(data.hourly.wind_direction_10m[idx]),
      cloudCover: data.hourly.cloud_cover[idx],
      sunshine: Math.round((data.hourly.sunshine_duration?.[idx] ?? 0) / 60),
    })
  }

  return hours
}

/** Fetch current weather from Open-Meteo */
export async function fetchOpenMeteoCurrentWeather(lat: number, lon: number): Promise<CurrentWeather | null> {
  const url = `${BASE_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m,relative_humidity_2m,surface_pressure,precipitation&timezone=Europe/Zurich`
  const res = await fetch(url)
  if (!res.ok) return null

  const data = await res.json() as OpenMeteoCurrentResponse
  const c = data.current

  return {
    temp: c.temperature_2m,
    windSpeed: c.wind_speed_10m,
    windDir: windDirFromDegrees(c.wind_direction_10m),
    humidity: c.relative_humidity_2m,
    pressure: c.surface_pressure,
    precip: c.precipitation,
    stationName: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    measuredAt: c.time,
  }
}

// --- Response types ---

type OpenMeteoDailyResponse = {
  daily: {
    time: string[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
    weather_code: number[]
    wind_speed_10m_max: number[]
    wind_direction_10m_dominant: number[]
  }
}

type OpenMeteoHourlyResponse = {
  hourly: {
    time: string[]
    temperature_2m: number[]
    precipitation: number[]
    wind_speed_10m: number[]
    wind_direction_10m: number[]
    cloud_cover: number[]
    sunshine_duration?: number[]
  }
}

type OpenMeteoCurrentResponse = {
  current: {
    temperature_2m: number
    wind_speed_10m: number
    wind_direction_10m: number
    relative_humidity_2m: number
    surface_pressure: number
    precipitation: number
    time: string
  }
}
