#!/usr/bin/env node

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createWeatherMcpServer } from './tools.js'

async function main() {
  const server = createWeatherMcpServer()
  const transport = new StdioServerTransport()
  await server.connect(transport)

  const mock = !!process.env.WEATHER_MOCK
  console.error(`[swiss-weather-mcp] Running in ${mock ? 'MOCK' : 'LIVE'} mode`)
  console.error('[swiss-weather-mcp] Swiss locations: MeteoSwiss STAC API')
  console.error('[swiss-weather-mcp] Worldwide: Open-Meteo API')
}

main().catch((err) => {
  console.error('[swiss-weather-mcp] Fatal error:', err)
  process.exit(1)
})
