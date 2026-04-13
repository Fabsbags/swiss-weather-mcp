import type { WeatherData, HourlyForecast, CurrentWeather } from './types.js'

/** One-liner for sbb-mcp connection results */
export function formatWeatherSummary(data: WeatherData): string {
  return `${data.tempMin}-${data.tempMax}°C, ${data.symbol}, ${data.precipProb}% rain`
}

/** Full daily forecast for standalone MCP */
export function formatDailyForecast(location: string, date: string, data: WeatherData): string {
  const lines = [
    `## Weather: ${location} — ${date}`,
    '',
    `| | |`,
    `|---|---|`,
    `| **Condition** | ${data.symbol} |`,
    `| **Temperature** | ${data.tempMin}°C – ${data.tempMax}°C |`,
    `| **Precipitation** | ${data.precipProb}% chance |`,
  ]

  if (data.windSpeed > 0) {
    lines.push(`| **Wind** | ${data.windSpeed} km/h ${data.windDir} |`)
  }

  return lines.join('\n')
}

/** Hourly forecast as markdown table */
export function formatHourlyForecast(location: string, date: string, hours: HourlyForecast[]): string {
  const lines = [
    `## Hourly Forecast: ${location} — ${date}`,
    '',
    '| Hour | Temp | Precip | Wind | Cloud | Sun |',
    '|------|------|--------|------|-------|-----|',
  ]

  for (const h of hours) {
    lines.push(
      `| ${h.hour} | ${h.temp}°C | ${h.precip}mm | ${h.windSpeed}km/h ${h.windDir} | ${h.cloudCover}% | ${h.sunshine}min |`
    )
  }

  return lines.join('\n')
}

/** Current conditions */
export function formatCurrentWeather(data: CurrentWeather): string {
  return [
    `## Current Weather: ${data.stationName}`,
    '',
    `| | |`,
    `|---|---|`,
    `| **Temperature** | ${data.temp}°C |`,
    `| **Wind** | ${data.windSpeed} km/h ${data.windDir} |`,
    `| **Humidity** | ${data.humidity}% |`,
    `| **Pressure** | ${data.pressure} hPa |`,
    `| **Precipitation** | ${data.precip} mm |`,
    `| **Measured at** | ${data.measuredAt} |`,
  ].join('\n')
}

/** Multi-day overview */
export function formatMultiDay(location: string, startDate: string, days: WeatherData[]): string {
  const lines = [
    `## ${days.length}-Day Forecast: ${location}`,
    '',
    '| Date | Temp | Precip | Condition |',
    '|------|------|--------|-----------|',
  ]

  const start = new Date(startDate)
  for (let i = 0; i < days.length; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    const day = days[i]
    lines.push(`| ${dateStr} | ${day.tempMin}–${day.tempMax}°C | ${day.precipProb}% | ${day.symbol} |`)
  }

  return lines.join('\n')
}

/** Travel weather: origin + destination side by side */
export function formatTravelWeather(fromName: string, fromData: WeatherData | null, toName: string, toData: WeatherData | null, date: string): string {
  const lines = [
    `## Travel Weather — ${date}`,
    '',
    '| | ' + fromName + ' | ' + toName + ' |',
    '|---|---|---|',
  ]

  const f = fromData
  const t = toData

  lines.push(`| **Condition** | ${f?.symbol ?? '—'} | ${t?.symbol ?? '—'} |`)
  lines.push(`| **Temperature** | ${f ? `${f.tempMin}–${f.tempMax}°C` : '—'} | ${t ? `${t.tempMin}–${t.tempMax}°C` : '—'} |`)
  lines.push(`| **Precipitation** | ${f ? `${f.precipProb}%` : '—'} | ${t ? `${t.precipProb}%` : '—'} |`)

  return lines.join('\n')
}
