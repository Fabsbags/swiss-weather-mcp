import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchOpenMeteoDailyForecast, fetchOpenMeteoHourlyForecast, fetchOpenMeteoCurrentWeather } from '../api/openmeteo.js'
import { cacheClear } from '../cache.js'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

beforeEach(() => {
  vi.clearAllMocks()
  cacheClear()
})

const SAMPLE_DAILY_RESPONSE = {
  daily: {
    time: ['2026-04-09', '2026-04-10', '2026-04-11'],
    temperature_2m_max: [22, 19, 16],
    temperature_2m_min: [10, 7, 4],
    precipitation_probability_max: [5, 45, 90],
    weather_code: [2, 3, 63],
    wind_speed_10m_max: [15, 20, 30],
    wind_direction_10m_dominant: [180, 225, 270],
  },
}

describe('fetchOpenMeteoDailyForecast', () => {
  it('returns weather data for a location and date', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(SAMPLE_DAILY_RESPONSE),
    })

    const data = await fetchOpenMeteoDailyForecast(46.11, 8.29, '2026-04-09')
    expect(data).not.toBeNull()
    expect(data!.tempMax).toBe(22)
    expect(data!.tempMin).toBe(10)
    expect(data!.precipProb).toBe(5)
    expect(data!.symbol).toBe('partly cloudy')
    expect(data!.windSpeed).toBe(15)
  })

  it('returns null when date is out of range', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(SAMPLE_DAILY_RESPONSE),
    })

    const data = await fetchOpenMeteoDailyForecast(46.11, 8.29, '2026-05-01')
    expect(data).toBeNull()
  })
})

describe('fetchOpenMeteoCurrentWeather', () => {
  it('returns current conditions', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        current: {
          temperature_2m: 18.5,
          wind_speed_10m: 12,
          wind_direction_10m: 225,
          relative_humidity_2m: 65,
          surface_pressure: 1013,
          precipitation: 0,
          time: '2026-04-09T14:00',
        },
      }),
    })

    const data = await fetchOpenMeteoCurrentWeather(46.11, 8.29)
    expect(data).not.toBeNull()
    expect(data!.temp).toBe(18.5)
    expect(data!.windSpeed).toBe(12)
    expect(data!.windDir).toBe('SW')
    expect(data!.humidity).toBe(65)
  })
})
