import { describe, expect, it } from 'vitest'
import { formatDecimal, parseDecimal } from './numbers.ts'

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
