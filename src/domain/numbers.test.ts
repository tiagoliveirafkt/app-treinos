import { describe, expect, it } from 'vitest'
import { formatChange, formatDecimal, formatNumber, formatPercent, parseDecimal } from './numbers.ts'

describe('parseDecimal', () => {
  it('aceita vírgula e ponto', () => {
    expect(parseDecimal('2,5')).toBe(2.5)
    expect(parseDecimal('20.5')).toBe(20.5)
    expect(parseDecimal(' 12 ')).toBe(12)
  })
  it('vazio ou inválido vira null', () => {
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('abc')).toBeNull()
  })
})

describe('formatDecimal', () => {
  it('usa vírgula e não mostra zeros à toa', () => {
    expect(formatDecimal(2.5)).toBe('2,5')
    expect(formatDecimal(20)).toBe('20')
    expect(formatDecimal(null)).toBe('')
  })
})

describe('formatNumber, formatChange, formatPercent', () => {
  it('formata no padrão brasileiro', () => {
    expect(formatNumber(1234.56)).toBe('1.234,6')
    expect(formatNumber(1234.56, 0)).toBe('1.235')
    expect(formatChange(0.123)).toBe('+12%')
    expect(formatChange(-0.051)).toBe('−5%')
    expect(formatChange(0.004)).toBe('0%')
    expect(formatPercent(0.853)).toBe('85%')
  })
})
