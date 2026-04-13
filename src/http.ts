#!/usr/bin/env node

import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js'
import { createWeatherMcpServer } from './tools.js'
import { isRateLimited } from './rate-limit.js'

const useMock = !!process.env.WEATHER_MOCK

async function main() {
  const port = parseInt(process.env.PORT || '3002')
  const app = createMcpExpressApp({ host: '0.0.0.0' })

  app.post('/mcp', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown'
    if (isRateLimited(ip)) {
      res.status(429).json({ error: 'Too many requests. Max 60 per minute.' })
      return
    }

    const server = createWeatherMcpServer()
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    try {
      await server.connect(transport)
      await transport.handleRequest(req, res, req.body)
    } finally {
      await transport.close()
      await server.close()
    }
  })

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', mode: useMock ? 'mock' : 'live' })
  })

  app.get('/.well-known/mcp/server-card.json', (_req, res) => {
    res.json({
      name: 'swiss-weather-mcp',
      description: 'Swiss weather forecasts and current conditions — MeteoSwiss + Open-Meteo',
      homepage: 'https://github.com/Fabsbags/swiss-weather-mcp',
    })
  })

  app.listen(port, '0.0.0.0', () => {
    console.log(`[swiss-weather-mcp] HTTP server listening on port ${port}`)
    console.log(`[swiss-weather-mcp] MCP endpoint: http://0.0.0.0:${port}/mcp`)
    console.log(`[swiss-weather-mcp] Mode: ${useMock ? 'MOCK' : 'LIVE'}`)
    console.log(`[swiss-weather-mcp] Rate limit: 60 req/min per IP`)
  })
}

main().catch((err) => {
  console.error('[swiss-weather-mcp] Fatal error:', err)
  process.exit(1)
})
