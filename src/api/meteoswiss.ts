import type { WeatherData, HourlyForecast, CurrentWeather, Location } from '../types.js'
import { METEOSWISS_SYMBOLS, windDirFromDegrees } from '../types.js'
import { cacheGet, cacheSet, TTL } from '../cache.js'

const STAC_BASE = 'https://data.geo.admin.ch/api/stac/v1'
const FORECAST_COLLECTION = 'ch.meteoschweiz.ogd-local-forecasting'
const SMN_COLLECTION = 'ch.meteoschweiz.ogd-smn'

/** Parse MeteoSwiss semicolon-separated CSV into station -> date -> value map */
export function parseMeteoSwissCsv(text: string): Map<string, Map<string, number>> {
  const lines = text.split('\n').filter(l => l.trim())
  if (lines.length < 2) return new Map()

  const headers = lines[0].split(';')
  // headers[0] is "stn", rest are date/time keys
  const dateKeys = headers.slice(1).map(h => h.trim())

  const result = new Map<string, Map<string, number>>()
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(';')
    const stationId = parts[0].trim()
    const values = new Map<string, number>()
    for (let j = 1; j < parts.length && j - 1 < dateKeys.length; j++) {
      values.set(dateKeys[j - 1], parseFloat(parts[j]))
    }
    result.set(stationId, values)
  }
  return result
}

/** Fetch the latest STAC item for a collection and get asset URLs */
async function fetchStacAssets(collection: string): Promise<Record<string, string>> {
  const cacheKey = `stac:${collection}`
  const cached = cacheGet<Record<string, string>>(cacheKey)
  if (cached) return cached

  const url = `${STAC_BASE}/collections/${collection}/items?limit=1`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`STAC fetch failed: ${res.status}`)

  const data = (await res.json()) as {
    features: Array<{ assets: Record<string, { href: string }> }>
  }
  if (!data.features || data.features.length === 0) throw new Error('No STAC items found')

  const assets: Record<string, string> = {}
  for (const [key, val] of Object.entries(data.features[0].assets)) {
    assets[key] = val.href
  }
  cacheSet(cacheKey, assets, TTL.DAILY_FORECAST)
  return assets
}

/** Download and parse a single parameter CSV, cached */
async function fetchParameterCsv(
  url: string,
  cacheKey: string,
  ttl: number,
): Promise<Map<string, Map<string, number>>> {
  const cached = cacheGet<Map<string, Map<string, number>>>(cacheKey)
  if (cached) return cached

  const res = await fetch(url)
  if (!res.ok) throw new Error(`CSV fetch failed: ${res.status} from ${url}`)

  const text = await res.text()
  const parsed = parseMeteoSwissCsv(text)
  cacheSet(cacheKey, parsed, ttl)
  return parsed
}

/** Fetch daily forecast for a Swiss location */
export async function fetchDailyForecast(
  location: Location,
  date: string,
): Promise<WeatherData | null> {
  const dateKey = date.replace(/-/g, '')
  const assets = await fetchStacAssets(FORECAST_COLLECTION)

  const params = ['tre200dx', 'tre200dn', 'rka150p0', 'jp2000d0']
  const csvs = await Promise.all(
    params.map(p => {
      const url = assets[p]
      if (!url) return Promise.resolve(new Map<string, Map<string, number>>())
      return fetchParameterCsv(url, `meteoswiss:daily:${p}`, TTL.DAILY_FORECAST)
    }),
  )

  const [maxTempMap, minTempMap, precipMap, symbolMap] = csvs
  const sid = location.pointId

  const tempMax = maxTempMap.get(sid)?.get(dateKey)
  const tempMin = minTempMap.get(sid)?.get(dateKey)
  const precipProb = precipMap.get(sid)?.get(dateKey)
  const symbolCode = symbolMap.get(sid)?.get(dateKey)

  if (tempMax === undefined || tempMin === undefined) return null

  return {
    tempMax,
    tempMin,
    precipProb: precipProb ?? 0,
    symbol: METEOSWISS_SYMBOLS[symbolCode ?? 0] || 'unknown',
    windSpeed: 0, // daily CSVs don't include wind -- acceptable for daily summary
    windDir: '',
  }
}

/** Fetch hourly forecast for a Swiss location on a specific date */
export async function fetchHourlyForecast(
  location: Location,
  date: string,
): Promise<HourlyForecast[]> {
  const dateKey = date.replace(/-/g, '')
  const assets = await fetchStacAssets(FORECAST_COLLECTION)

  const params = ['tre200h0', 'rre150h0', 'fu3010h0', 'dkl010h0', 'ods000h0', 'sre000h0']
  const csvs = await Promise.all(
    params.map(p => {
      const url = assets[p]
      if (!url) return Promise.resolve(new Map<string, Map<string, number>>())
      return fetchParameterCsv(url, `meteoswiss:hourly:${p}`, TTL.HOURLY_FORECAST)
    }),
  )

  const [tempMap, precipMap, windMap, windDirMap, cloudMap, sunMap] = csvs
  const sid = location.pointId
  const hours: HourlyForecast[] = []

  for (let h = 0; h < 24; h++) {
    const hh = String(h).padStart(2, '0')
    const timeKey = `${dateKey}${hh}00`

    hours.push({
      hour: `${hh}:00`,
      temp: tempMap.get(sid)?.get(timeKey) ?? 0,
      precip: precipMap.get(sid)?.get(timeKey) ?? 0,
      windSpeed: windMap.get(sid)?.get(timeKey) ?? 0,
      windDir: windDirFromDegrees(windDirMap.get(sid)?.get(timeKey) ?? 0),
      cloudCover: cloudMap.get(sid)?.get(timeKey) ?? 0,
      sunshine: sunMap.get(sid)?.get(timeKey) ?? 0,
    })
  }

  return hours
}

/** Fetch current conditions from nearest SMN station */
export async function fetchCurrentConditions(
  location: Location,
): Promise<CurrentWeather | null> {
  const assets = await fetchStacAssets(SMN_COLLECTION)

  // SMN station IDs are 3-letter codes for type=station, not available for plz/mountain
  // For plz/mountain locations, we'd need nearest-station lookup -- simplified here
  const sid = location.type === 'station' ? location.pointId : ''
  if (!sid) return null

  // Fetch temperature (most recent 10-min measurement)
  const tempUrl = assets['ogd-smn_tre200s0']
  if (!tempUrl) return null

  const tempCsv = await fetchParameterCsv(tempUrl, 'meteoswiss:current:tre200s0', TTL.CURRENT)
  const stationData = tempCsv.get(sid)
  if (!stationData) return null

  // Get the most recent timestamp
  const keys = [...stationData.keys()].sort()
  const latest = keys[keys.length - 1]
  if (!latest) return null

  return {
    temp: stationData.get(latest) ?? 0,
    windSpeed: 0,
    windDir: '',
    humidity: 0,
    pressure: 0,
    precip: 0,
    stationName: location.name,
    measuredAt: latest,
  }
}
