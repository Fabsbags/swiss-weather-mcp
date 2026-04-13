import type { WeatherData, HourlyForecast, CurrentWeather, Location } from '../types.js'

export const MOCK_LOCATIONS: Location[] = [
  { name: 'Zürich', lat: 47.3769, lon: 8.5417, altitude: 408, type: 'plz', pointId: '8001', pointTypeId: 2 },
  { name: 'Bern', lat: 46.9481, lon: 7.4474, altitude: 540, type: 'plz', pointId: '3001', pointTypeId: 2 },
  { name: 'Zermatt', lat: 46.0207, lon: 7.7491, altitude: 1608, type: 'plz', pointId: '6300', pointTypeId: 2 },
  { name: 'Luzern', lat: 47.0502, lon: 8.3093, altitude: 436, type: 'plz', pointId: '6003', pointTypeId: 2 },
  { name: 'Interlaken', lat: 46.6863, lon: 7.8632, altitude: 567, type: 'plz', pointId: '3800', pointTypeId: 2 },
  { name: 'Jungfraujoch', lat: 46.5475, lon: 7.9853, altitude: 3580, type: 'mountain', pointId: 'JFJ', pointTypeId: 3 },
]

export function mockDailyForecast(_location: string, _date: string): WeatherData {
  return { tempMin: 6, tempMax: 19, precipProb: 10, symbol: 'mostly sunny', windSpeed: 12, windDir: 'W' }
}

export function mockHourlyForecast(_location: string, _date: string): HourlyForecast[] {
  return Array.from({ length: 24 }, (_, i) => ({
    hour: `${String(i).padStart(2, '0')}:00`,
    temp: 8 + Math.round(Math.sin((i - 6) / 24 * Math.PI * 2) * 6),
    precip: i >= 14 && i <= 16 ? 0.5 : 0,
    windSpeed: 8 + Math.round(Math.random() * 8),
    windDir: 'W',
    cloudCover: i >= 12 ? 45 : 15,
    sunshine: i >= 6 && i <= 20 ? (i >= 12 ? 30 : 50) : 0,
  }))
}

export function mockCurrentWeather(_location: string): CurrentWeather {
  return {
    temp: 15.3,
    windSpeed: 10,
    windDir: 'SW',
    humidity: 62,
    pressure: 1018,
    precip: 0,
    stationName: 'Mock Station',
    measuredAt: new Date().toISOString(),
  }
}
