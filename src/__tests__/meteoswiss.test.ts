import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchDailyForecast, fetchHourlyForecast, fetchCurrentConditions, parseMeteoSwissCsv } from '../api/meteoswiss.js'
import type { WeatherData, Location } from '../types.js'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

beforeEach(() => {
  vi.clearAllMocks()
})

// Sample daily CSV: semicolon-separated, first row is header with timestamps
const SAMPLE_DAILY_CSV = `stn;20260409;20260410;20260411;20260412
6300;18;15;12;20
8001;22;19;16;23`

const SAMPLE_PRECIP_CSV = `stn;20260409;20260410;20260411;20260412
6300;0;30;80;10
8001;5;45;90;15`

const SAMPLE_SYMBOL_CSV = `stn;20260409;20260410;20260411;20260412
6300;1;3;7;2
8001;2;4;8;1`

describe('parseMeteoSwissCsv', () => {
  it('parses semicolon-separated CSV into station->date->value map', () => {
    const result = parseMeteoSwissCsv(SAMPLE_DAILY_CSV)
    expect(result.get('6300')?.get('20260409')).toBe(18)
    expect(result.get('8001')?.get('20260412')).toBe(23)
  })

  it('handles missing values gracefully', () => {
    const csv = `stn;20260409\n6300;-`
    const result = parseMeteoSwissCsv(csv)
    expect(result.get('6300')?.get('20260409')).toBeNaN()
  })
})

describe('fetchDailyForecast', () => {
  it('returns weather data for a Swiss location and date', async () => {
    // Mock STAC items response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        features: [{
          id: '2026-04-09',
          assets: {
            'tre200dx': { href: 'https://data.geo.admin.ch/tre200dx.csv' },
            'tre200dn': { href: 'https://data.geo.admin.ch/tre200dn.csv' },
            'rka150p0': { href: 'https://data.geo.admin.ch/rka150p0.csv' },
            'jp2000d0': { href: 'https://data.geo.admin.ch/jp2000d0.csv' },
          },
        }],
      }),
    })
    // Mock CSV downloads (4 parameters)
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(SAMPLE_DAILY_CSV) })       // tre200dx (max)
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(`stn;20260409;20260410;20260411;20260412\n6300;4;3;1;8\n8001;10;7;4;11`) }) // tre200dn (min)
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(SAMPLE_PRECIP_CSV) })      // rka150p0
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(SAMPLE_SYMBOL_CSV) })      // jp2000d0

    const location: Location = { name: 'Zermatt', lat: 46.02, lon: 7.75, altitude: 1608, type: 'plz', pointId: '6300', pointTypeId: 2 }
    const data = await fetchDailyForecast(location, '2026-04-09')

    expect(data).not.toBeNull()
    expect(data!.tempMax).toBe(18)
    expect(data!.tempMin).toBe(4)
    expect(data!.precipProb).toBe(0)
    expect(data!.symbol).toBe('sunny')
  })
})
