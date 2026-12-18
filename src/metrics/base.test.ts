import { describe, expect, it } from 'vitest'
import { bodyweightLookup, change, effectiveLoad, epley, itemVolume, sessionVolume, set1RM, setVolume, workSets } from './base.ts'
import { bench, plank, pullup, session } from './fixtures.ts'

const m = (date: string, weightKg: number | null, deletedAt: string | null = null) => ({ date, weightKg, deletedAt })

describe('carga efetiva e volume', () => {
  it('carga total vezes reps; reps vazias valem as reps padrão', () => {
    expect(setVolume({ loadKg: 60, reps: 10 }, bench, 80)).toBe(600)
    expect(setVolume({ loadKg: 60, reps: null }, bench, 80)).toBe(720)
  })

  it('peso corporal entra só em exercício de peso corporal', () => {
    expect(effectiveLoad({ loadKg: 10 }, pullup, 80)).toBe(90)
    expect(effectiveLoad({ loadKg: null }, pullup, 80)).toBe(80)
    expect(effectiveLoad({ loadKg: 60 }, bench, 80)).toBe(60)
    expect(setVolume({ loadKg: null, reps: 8 }, pullup, 80)).toBe(640)
    expect(setVolume({ loadKg: null, reps: 8 }, pullup, null)).toBe(0) // peso nunca medido
  })

  it('série por tempo não tem volume', () => {
    expect(setVolume({ loadKg: null, reps: null }, plank, 80)).toBe(0)
  })

  it('aquecimento e exercício pulado ficam fora', () => {
    const b = session('2026-03-02T10:00:00Z', [
      { exercise: bench, sets: [[20, 15, 'w'], [60, 10], [60, 8]] },
      { exercise: pullup, sets: [[null, 8]], skipped: true },
    ])
    expect(workSets(b.items[0])).toHaveLength(2)
    expect(workSets(b.items[1])).toHaveLength(0)
    expect(itemVolume(b.items[0], 80)).toBe(1080)
    expect(sessionVolume(b, 80)).toBe(1080)
  })
})

describe('1RM estimado (Epley)', () => {
  it('C_ef × (1 + reps/30), só de 1 a 12 reps', () => {
    expect(epley(100, 10)).toBeCloseTo(133.333, 2)
    expect(epley(100, 1)).toBeCloseTo(103.333, 2)
    expect(epley(100, 13)).toBeNull()
    expect(epley(0, 5)).toBeNull()
  })

  it('usa a carga efetiva e ignora séries por tempo', () => {
    expect(set1RM({ loadKg: 10, reps: 6 }, pullup, 80)).toBeCloseTo(108)
    expect(set1RM({ loadKg: null, reps: null }, plank, 80)).toBeNull()
  })
})

describe('peso corporal na data', () => {
  const at = bodyweightLookup([m('2026-02-01', 80), m('2026-03-01', 82), m('2026-04-01', null), m('2026-03-15', 99, '2026-03-16')])

  it('usa a medição mais recente até o dia, ignorando excluídas e vazias', () => {
    expect(at('2026-02-20T10:00:00Z')).toBe(80)
    expect(at('2026-03-01T10:00:00Z')).toBe(82)
    expect(at('2026-05-01T10:00:00Z')).toBe(82)
  })

  it('antes da primeira medição usa a primeira; sem medições, null', () => {
    expect(at('2025-12-01T10:00:00Z')).toBe(80)
    expect(bodyweightLookup([])('2026-01-01T00:00:00Z')).toBeNull()
  })
})

describe('change', () => {
  it('variação relativa, sem base vira null', () => {
    expect(change(110, 100)).toBeCloseTo(0.1)
    expect(change(90, 100)).toBeCloseTo(-0.1)
    expect(change(5, 0)).toBeNull()
    expect(change(5, null)).toBeNull()
  })
})
