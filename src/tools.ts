import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getWeather, getHourlyWeather, getCurrentWeather, getMultiDayWeather, getTravelWeather } from './api/resolver.js'
import { searchLocations } from './api/locations.js'
import { mockDailyForecast, mockHourlyForecast, mockCurrentWeather, MOCK_LOCATIONS } from './api/mock.js'
import { formatDailyForecast, formatHourlyForecast, formatCurrentWeather, formatMultiDay, formatTravelWeather } from './formatters.js'

const useMock = !!process.env.WEATHER_MOCK

function errorResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err)
  return { content: [{ type: 'text' as const, text: `Error: ${message}` }], isError: true as const }
}

export function createWeatherMcpServer(): McpServer {
  const server = new McpServer({
    name: 'swiss-weather-mcp',
    version: '0.1.0',
    description: 'Swiss weather forecasts, current conditions, and travel weather — MeteoSwiss for Switzerland, Open-Meteo worldwide',
  })

  // ─── Tool 1: get_forecast ─────────────────────────────────────────────
  server.tool(
    'get_forecast',
    'Get daily weather forecast for a location and date. Works for any Swiss city, ZIP code, or worldwide location.',
    {
      location: z.string().describe('City name, ZIP code, station name, or "lat,lon" (e.g. "Zermatt", "8001", "46.02,7.75")'),
      date: z.string().describe('Forecast date YYYY-MM-DD (up to 9 days ahead for Swiss, 16 days worldwide)'),
    },
    { title: 'Get Forecast', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async ({ location, date }) => {
      try {
        if (useMock) {
          const data = mockDailyForecast(location, date)
          return { content: [{ type: 'text', text: formatDailyForecast(location, date, data) }] }
        }
        const data = await getWeather(location, date)
        if (!data) return { content: [{ type: 'text', text: `No forecast available for "${location}" on ${date}.` }] }
        return { content: [{ type: 'text', text: formatDailyForecast(location, date, data) }] }
      } catch (err) { return errorResult(err) }
    },
  )

  // ─── Tool 2: get_hourly_forecast ──────────────────────────────────────
  server.tool(
    'get_hourly_forecast',
    'Get hour-by-hour weather forecast for a specific day. Useful for planning departure/arrival times.',
    {
      location: z.string().describe('City name, ZIP code, station name, or "lat,lon"'),
      date: z.string().describe('Forecast date YYYY-MM-DD'),
    },
    { title: 'Get Hourly Forecast', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async ({ location, date }) => {
      try {
        if (useMock) {
          const hours = mockHourlyForecast(location, date)
          return { content: [{ type: 'text', text: formatHourlyForecast(location, date, hours) }] }
        }
        const hours = await getHourlyWeather(location, date)
        if (hours.length === 0) return { content: [{ type: 'text', text: `No hourly forecast available for "${location}" on ${date}.` }] }
        return { content: [{ type: 'text', text: formatHourlyForecast(location, date, hours) }] }
      } catch (err) { return errorResult(err) }
    },
  )

  // ─── Tool 3: get_current_weather ──────────────────────────────────────
  server.tool(
    'get_current_weather',
    'Get current real-time weather conditions at a location. Uses MeteoSwiss stations for Switzerland (updated every 10 min), Open-Meteo for worldwide.',
    {
      location: z.string().describe('City name, ZIP code, station name, or "lat,lon"'),
    },
    { title: 'Get Current Weather', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async ({ location }) => {
      try {
        if (useMock) {
          const data = mockCurrentWeather(location)
          return { content: [{ type: 'text', text: formatCurrentWeather(data) }] }
        }
        const data = await getCurrentWeather(location)
        if (!data) return { content: [{ type: 'text', text: `No current weather data available for "${location}".` }] }
        return { content: [{ type: 'text', text: formatCurrentWeather(data) }] }
      } catch (err) { return errorResult(err) }
    },
  )

  // ─── Tool 4: get_multi_day_forecast ───────────────────────────────────
  server.tool(
    'get_multi_day_forecast',
    'Get a multi-day weather overview for trip planning. Returns one row per day with temperature, precipitation, and conditions.',
    {
      location: z.string().describe('City name, ZIP code, station name, or "lat,lon"'),
      start_date: z.string().describe('First day YYYY-MM-DD'),
      days: z.number().min(1).max(16).default(5).describe('Number of days (1-9 for Swiss, 1-16 worldwide)'),
    },
    { title: 'Get Multi-Day Forecast', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async ({ location, start_date, days }) => {
      try {
        if (useMock) {
          const mockDays = Array.from({ length: days }, () => mockDailyForecast(location, start_date))
          return { content: [{ type: 'text', text: formatMultiDay(location, start_date, mockDays) }] }
        }
        const forecasts = await getMultiDayWeather(location, start_date, days)
        if (forecasts.length === 0) return { content: [{ type: 'text', text: `No multi-day forecast available for "${location}".` }] }
        return { content: [{ type: 'text', text: formatMultiDay(location, start_date, forecasts) }] }
      } catch (err) { return errorResult(err) }
    },
  )

  // ─── Tool 5: get_travel_weather ───────────────────────────────────────
  server.tool(
    'get_travel_weather',
    'Get weather at both origin and destination for a travel day. Shows side-by-side comparison.',
    {
      from: z.string().describe('Origin location (city, ZIP, or "lat,lon")'),
      to: z.string().describe('Destination location'),
      date: z.string().describe('Travel date YYYY-MM-DD'),
    },
    { title: 'Get Travel Weather', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async ({ from, to, date }) => {
      try {
        if (useMock) {
          const fromData = mockDailyForecast(from, date)
          const toData = mockDailyForecast(to, date)
          return { content: [{ type: 'text', text: formatTravelWeather(from, fromData, to, toData, date) }] }
        }
        const result = await getTravelWeather(from, to, date)
        return { content: [{ type: 'text', text: formatTravelWeather(result.fromName, result.from, result.toName, result.to, date) }] }
      } catch (err) { return errorResult(err) }
    },
  )

  // ─── Tool 6: search_locations ─────────────────────────────────────────
  server.tool(
    'search_locations',
    'Search Swiss weather locations by name or ZIP code. Returns location IDs, coordinates, and altitude. Covers ~6,000 Swiss locations.',
    {
      query: z.string().describe('Location name or ZIP code (e.g. "Zermatt", "8001", "Jungfraujoch")'),
      limit: z.number().min(1).max(20).default(10).describe('Maximum results'),
    },
    { title: 'Search Locations', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    async ({ query, limit }) => {
      try {
        if (useMock) {
          const results = MOCK_LOCATIONS.filter(l => l.name.toLowerCase().includes(query.toLowerCase()))
          const lines = results.map(l => `- **${l.name}** (${l.type}, ${l.altitude}m) — ${l.lat}, ${l.lon}`)
          return { content: [{ type: 'text', text: lines.length > 0 ? lines.join('\n') : `No locations matching "${query}"` }] }
        }
        const results = await searchLocations(query, limit)
        if (results.length === 0) return { content: [{ type: 'text', text: `No Swiss locations matching "${query}". Try a city name or ZIP code.` }] }
        const lines = results.map(l => `- **${l.name}** (${l.type}, ${l.altitude}m) — ${l.lat}, ${l.lon}`)
        return { content: [{ type: 'text', text: lines.join('\n') }] }
      } catch (err) { return errorResult(err) }
    },
  )

  return server
}
