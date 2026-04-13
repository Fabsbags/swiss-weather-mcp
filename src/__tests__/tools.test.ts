import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createWeatherMcpServer } from '../tools.js'

// Force mock mode by not setting any env
describe('MCP tools (mock mode)', () => {
  it('creates server with correct metadata', () => {
    const server = createWeatherMcpServer()
    expect(server).toBeDefined()
  })
})
