import { describe, it, expect } from 'vitest'
import { formatDailyForecast, formatHourlyForecast, formatCurrentWeather, formatMultiDay, formatTravelWeather, formatWeatherSummary } from '../formatters.js'
import type { WeatherData, HourlyForecast, CurrentWeather } from '../types.js'

const SUNNY_DAY: WeatherData = { tempMin: 4, tempMax: 18, precipProb: 0, symbol: 'sunny', windSpeed: 12, windDir: 'NW' }
const RAINY_DAY: WeatherData = { tempMin: 8, tempMax: 14, precipProb: 85, symbol: 'rain', windSpeed: 25, windDir: 'SW' }

describe('formatWeatherSummary', () => {
  it('formats a one-liner for sbb-mcp', () => {
    const result = formatWeatherSummary(SUNNY_DAY)
    expect(result).toBe('4-18°C, sunny, 0% rain')
  })

  it('includes high precipitation', () => {
    const result = formatWeatherSummary(RAINY_DAY)
    expect(result).toBe('8-14°C, rain, 85% rain')
  })
})

describe('formatDailyForecast', () => {
  it('formats a full daily forecast', () => {
    const result = formatDailyForecast('Zermatt', '2026-04-12', SUNNY_DAY)
    expect(result).toContain('Zermatt')
    expect(result).toContain('2026-04-12')
    expect(result).toContain('18°C')
    expect(result).toContain('sunny')
  })
})

describe('formatHourlyForecast', () => {
  it('formats hourly table', () => {
    const hours: HourlyForecast[] = [
      { hour: '09:00', temp: 12, precip: 0, windSpeed: 8, windDir: 'W', cloudCover: 25, sunshine: 45 },
      { hour: '10:00', temp: 14, precip: 0.5, windSpeed: 10, windDir: 'W', cloudCover: 40, sunshine: 35 },
    ]
    const result = formatHourlyForecast('Zermatt', '2026-04-12', hours)
    expect(result).toContain('| Hour |')
    expect(result).toContain('09:00')
    expect(result).toContain('10:00')
  })
})

describe('formatCurrentWeather', () => {
  it('formats current conditions', () => {
    const current: CurrentWeather = { temp: 15.2, windSpeed: 8, windDir: 'NE', humidity: 65, pressure: 1013, precip: 0, stationName: 'Bern', measuredAt: '2026-04-09T14:00' }
    const result = formatCurrentWeather(current)
    expect(result).toContain('15.2°C')
    expect(result).toContain('Bern')
  })
})

describe('formatTravelWeather', () => {
  it('formats origin and destination weather', () => {
    const result = formatTravelWeather('Zurich', SUNNY_DAY, 'Zermatt', RAINY_DAY, '2026-04-12')
    expect(result).toContain('Zurich')
    expect(result).toContain('Zermatt')
    expect(result).toContain('sunny')
    expect(result).toContain('rain')
  })
})
