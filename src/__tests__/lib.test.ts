import { describe, it, expect, vi } from 'vitest'

// Test that lib exports are available
describe('library exports', () => {
  it('exports getWeatherSummary', async () => {
    const { getWeatherSummary } = await import('../lib.js')
    expect(typeof getWeatherSummary).toBe('function')
  })

  it('exports getWeatherForecast', async () => {
    const { getWeatherForecast } = await import('../lib.js')
    expect(typeof getWeatherForecast).toBe('function')
  })

  it('exports getMultiDayForecast', async () => {
    const { getMultiDayForecast } = await import('../lib.js')
    expect(typeof getMultiDayForecast).toBe('function')
  })
})
