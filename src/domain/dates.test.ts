import { describe, expect, it } from 'vitest'
import { daysSince, formatDaysAgo, formatElapsed } from './dates.ts'

describe('daysSince', () => {
  it('conta dias de calendário, não 24 horas', () => {
    const now = new Date(2026, 11, 17, 8, 0)
    expect(daysSince(new Date(2026, 11, 16, 23, 30).toISOString(), now)).toBe(1)
    expect(daysSince(new Date(2026, 11, 17, 0, 5).toISOString(), now)).toBe(0)
    expect(daysSince(new Date(2026, 11, 10, 12, 0).toISOString(), now)).toBe(7)
  })
})

describe('formatDaysAgo', () => {
  it('usa hoje, ontem e há N dias', () => {
    expect(formatDaysAgo(0)).toBe('hoje')
    expect(formatDaysAgo(1)).toBe('ontem')
    expect(formatDaysAgo(5)).toBe('há 5 dias')
  })
})

describe('formatElapsed', () => {
  it('mostra minutos e horas', () => {
    expect(formatElapsed(35 * 60000 + 59000)).toBe('35 min')
    expect(formatElapsed(65 * 60000)).toBe('1 h 05 min')
  })
})
