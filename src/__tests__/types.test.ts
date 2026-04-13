import { describe, it, expect } from 'vitest'
import type { WeatherData, Location, HourlyForecast } from '../types.js'

describe('WeatherData type', () => {
  it('has all required fields', () => {
    const data: WeatherData = {
      tempMin: 4,
      tempMax: 18,
      precipProb: 0,
      symbol: 'sunny',
      windSpeed: 12,
      windDir: 'NW',
    }
    expect(data.tempMin).toBe(4)
    expect(data.tempMax).toBe(18)
    expect(data.precipProb).toBe(0)
    expect(data.symbol).toBe('sunny')
    expect(data.windSpeed).toBe(12)
    expect(data.windDir).toBe('NW')
  })
})

describe('Location type', () => {
  it('has all required fields', () => {
    const loc: Location = {
      name: 'Zermatt',
      lat: 46.02,
      lon: 7.75,
      altitude: 1608,
      type: 'plz',
      pointId: '6300',
      pointTypeId: 2,
    }
    expect(loc.name).toBe('Zermatt')
    expect(loc.lat).toBe(46.02)
  })
})

describe('HourlyForecast type', () => {
  it('has all required fields', () => {
    const row: HourlyForecast = {
      hour: '09:00',
      temp: 12,
      precip: 0.0,
      windSpeed: 8,
      windDir: 'W',
      cloudCover: 25,
      sunshine: 45,
    }
    expect(row.hour).toBe('09:00')
    expect(row.temp).toBe(12)
  })
})
