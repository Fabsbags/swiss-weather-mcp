import { describe, it, expect, vi, beforeEach } from 'vitest'
import { cacheClear } from '../cache.js'
import { getWeather, getHourlyWeather, getCurrentWeather } from '../api/resolver.js'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

beforeEach(() => {
  vi.clearAllMocks()
  cacheClear()
})

// Swiss location metadata (loaded by resolver -> locations -> fetch)
const META_CSV = `point_type_id;point_id;point_name;point_name_short;point_altitude;lat;lon
2;6300;Zermatt;ZER;1608;46.0207;7.7491`

describe('getWeather', () => {
  it('routes Swiss location to MeteoSwiss', async () => {
    // 1. Location metadata
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(META_CSV) })
    // 2. STAC items
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        features: [{
          assets: {
            tre200dx: { href: 'https://example.com/tre200dx.csv' },
            tre200dn: { href: 'https://example.com/tre200dn.csv' },
            rka150p0: { href: 'https://example.com/rka150p0.csv' },
            jp2000d0: { href: 'https://example.com/jp2000d0.csv' },
          },
        }],
      }),
    })
    // 3-6. Four parameter CSVs
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(`stn;20260412\n6300;18`) })
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(`stn;20260412\n6300;4`) })
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(`stn;20260412\n6300;10`) })
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(`stn;20260412\n6300;1`) })

    const data = await getWeather('Zermatt', '2026-04-12')
    expect(data).not.toBeNull()
    expect(data!.tempMax).toBe(18)
    expect(data!.symbol).toBe('sunny')
  })

  it('routes non-Swiss location to Open-Meteo', async () => {
    // 1. Location metadata (no match for Domodossola)
    mockFetch.mockResolvedValueOnce({ ok: true, text: () => Promise.resolve(META_CSV) })
    // 2. Open-Meteo geocoding
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        results: [{ name: 'Domodossola', latitude: 46.12, longitude: 8.29, elevation: 277 }],
      }),
    })
    // 3. Open-Meteo daily forecast
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        daily: {
          time: ['2026-04-12'],
          temperature_2m_max: [20],
          temperature_2m_min: [8],
          precipitation_probability_max: [15],
          weather_code: [2],
          wind_speed_10m_max: [10],
          wind_direction_10m_dominant: [180],
        },
      }),
    })

    const data = await getWeather('Domodossola', '2026-04-12')
    expect(data).not.toBeNull()
    expect(data!.tempMax).toBe(20)
    expect(data!.symbol).toBe('partly cloudy')
  })
})
