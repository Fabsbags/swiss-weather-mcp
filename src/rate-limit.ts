/**
 * Simple in-memory rate limiter per IP.
 * 60 requests per minute per IP. Max 50k tracked IPs.
 */

const requests = new Map<string, { count: number; resetAt: number }>()

const WINDOW_MS = 60 * 1000
const MAX_REQUESTS = 60
const MAX_IPS = 50000

export function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = requests.get(ip)

  if (!entry || now >= entry.resetAt) {
    if (requests.size >= MAX_IPS) {
      for (const [k, v] of requests) {
        if (now >= v.resetAt) requests.delete(k)
      }
      if (requests.size >= MAX_IPS) {
        let toDrop = Math.floor(MAX_IPS * 0.1)
        for (const k of requests.keys()) {
          if (toDrop-- <= 0) break
          requests.delete(k)
        }
      }
    }
    requests.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return false
  }

  entry.count++
  return entry.count > MAX_REQUESTS
}

setInterval(() => {
  const now = Date.now()
  for (const [ip, entry] of requests) {
    if (now >= entry.resetAt) {
      requests.delete(ip)
    }
  }
}, 5 * 60 * 1000).unref()
