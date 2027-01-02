import { describe, it, expect } from 'vitest'
import { durationMinutes, formatDuration, sessionOf, weekdayOf } from '../tradeTime'

describe('tradeTime', () => {
  it('clasifica la sesión por hora UTC', () => {
    expect(sessionOf('2026-01-05T03:00:00Z')).toBe('Asia')
    expect(sessionOf('2026-01-05T09:30:00Z')).toBe('Londres')
    expect(sessionOf('2026-01-05T15:00:00Z')).toBe('Nueva York')
    expect(sessionOf('2026-01-05T22:00:00Z')).toBe('Fuera de sesión')
  })

  it('obtiene el día de la semana en hora local', () => {
    expect(weekdayOf(new Date(2026, 0, 5, 12, 0).toISOString())).toBe('Lunes')
  })

  it('calcula la duración en minutos', () => {
    expect(durationMinutes('2026-01-05T10:00:00Z', '2026-01-05T12:15:00Z')).toBe(135)
    expect(durationMinutes('2026-01-05T10:00:00Z', null)).toBeNull()
    expect(durationMinutes('2026-01-05T12:00:00Z', '2026-01-05T10:00:00Z')).toBeNull()
  })

  it('formatea la duración', () => {
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(135)).toBe('2h 15m')
    expect(formatDuration(120)).toBe('2h')
    expect(formatDuration(1500)).toBe('1d 1h')
    expect(formatDuration(null)).toBe('—')
  })
})
