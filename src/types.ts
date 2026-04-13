/** Daily weather forecast data — returned by both MeteoSwiss and Open-Meteo sources */
export type WeatherData = {
  tempMin: number
  tempMax: number
  precipProb: number       // 0-100 percentage
  symbol: string           // human-readable: "sunny", "partly cloudy", "light rain", etc.
  windSpeed: number        // km/h
  windDir: string          // compass: "N", "NE", "E", "SE", "S", "SW", "W", "NW"
}

/** Hourly forecast row */
export type HourlyForecast = {
  hour: string             // "09:00"
  temp: number             // °C
  precip: number           // mm
  windSpeed: number        // km/h
  windDir: string
  cloudCover: number       // 0-100 percentage
  sunshine: number         // minutes per hour
}

/** Swiss location from MeteoSwiss metadata */
export type Location = {
  name: string
  lat: number
  lon: number
  altitude: number
  type: 'station' | 'plz' | 'mountain'
  pointId: string
  pointTypeId: number      // 1=station, 2=plz, 3=mountain
}

/** Current weather conditions */
export type CurrentWeather = {
  temp: number
  windSpeed: number
  windDir: string
  humidity: number         // 0-100 percentage
  pressure: number         // hPa
  precip: number           // mm
  stationName: string
  measuredAt: string       // ISO timestamp
}

/** Weather symbol code mapping for MeteoSwiss */
export const METEOSWISS_SYMBOLS: Record<number, string> = {
  1: 'sunny',
  2: 'mostly sunny',
  3: 'partly cloudy',
  4: 'overcast',
  5: 'foggy',
  6: 'light rain',
  7: 'rain',
  8: 'heavy rain',
  9: 'light snow',
  10: 'snow',
  11: 'heavy snow',
  12: 'sleet',
  13: 'thunderstorm',
  14: 'hail',
}

/** WMO weather code mapping for Open-Meteo */
export const WMO_SYMBOLS: Record<number, string> = {
  0: 'sunny',
  1: 'mostly sunny',
  2: 'partly cloudy',
  3: 'overcast',
  45: 'foggy',
  48: 'foggy',
  51: 'light drizzle',
  53: 'drizzle',
  55: 'heavy drizzle',
  61: 'light rain',
  63: 'rain',
  65: 'heavy rain',
  71: 'light snow',
  73: 'snow',
  75: 'heavy snow',
  77: 'sleet',
  80: 'light showers',
  81: 'showers',
  82: 'heavy showers',
  85: 'light snow showers',
  86: 'snow showers',
  95: 'thunderstorm',
  96: 'thunderstorm with hail',
  99: 'thunderstorm with heavy hail',
}

/** Wind direction from degrees */
export function windDirFromDegrees(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}
