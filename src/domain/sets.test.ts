import { describe, expect, it } from 'vitest'
import { newRow } from '../db/rows.ts'
import type { SetEntry, SetEntryData } from '../db/types.ts'
import { formatSet, fromInput, isValidSet, prefillNextSet, toInput } from './sets.ts'

const barbell = { measureType: 'load_reps' as const, defaultReps: 12, usesBodyweight: false, barWeightKg: 20 }
const machine = { ...barbell, barWeightKg: null }
const pullup = { measureType: 'reps' as const, defaultReps: 12, usesBodyweight: true, barWeightKg: null }
const plank = { measureType: 'time' as const, defaultReps: 12, usesBodyweight: true, barWeightKg: null }

let n = 0
const set = (data: Partial<SetEntryData>): SetEntry =>
  newRow({
    sessionExerciseId: 'x',
    order: n++,
    isWarmup: false,
    reps: 12,
    loadKg: null,
    loadEnteredAsPlates: false,
    durationSec: null,
    restSec: null,
    loggedAt: '2026-12-01T18:00:00.000Z',
    ...data,
  })

describe('prefillNextSet', () => {
  const last = [
    set({ isWarmup: true, loadKg: 20, reps: 15 }),
    set({ loadKg: 60, reps: 12 }),
    set({ loadKg: 65, reps: 10 }),
    set({ loadKg: 70, reps: 8 }),
  ]

  it('sem histórico usa as reps padrão e deixa a carga vazia', () => {
    expect(prefillNextSet([], [], machine)).toEqual({ loadKg: null, reps: 12, durationSec: null, loadEnteredAsPlates: false })
    expect(prefillNextSet([], [], plank).reps).toBeNull()
  })

  it('primeira série repete a primeira série válida da última vez (aquecimento não conta)', () => {
    expect(prefillNextSet([], last, barbell)).toMatchObject({ loadKg: 60, reps: 12 })
  })

  it('segue a pirâmide da última vez enquanto o usuário repete os valores', () => {
    const today = [set({ isWarmup: true, loadKg: 20, reps: 15 }), set({ loadKg: 60, reps: 12 })]
    expect(prefillNextSet(today, last, barbell)).toMatchObject({ loadKg: 65, reps: 10 })
  })

  it('se mudou algo hoje, repete a última série de hoje', () => {
    const today = [set({ loadKg: 62.5, reps: 12 })]
    expect(prefillNextSet(today, last, barbell)).toMatchObject({ loadKg: 62.5, reps: 12 })
  })

  it('passou do número de séries da última vez: repete a última de hoje', () => {
    const today = [set({ loadKg: 60, reps: 12 }), set({ loadKg: 65, reps: 10 }), set({ loadKg: 70, reps: 8 })]
    expect(prefillNextSet(today, last, barbell)).toMatchObject({ loadKg: 70, reps: 8 })
  })

  it('reps vazias em carga e reps viram as reps padrão', () => {
    expect(prefillNextSet([], [set({ loadKg: 30, reps: null })], machine)).toMatchObject({ loadKg: 30, reps: 12 })
  })
})

describe('toInput e fromInput', () => {
  it('anilhas somam a barra e voltam a aparecer como anilhas', () => {
    const values = fromInput({ load: '40', plates: true, reps: '10', duration: '' }, barbell)
    expect(values).toEqual({ loadKg: 60, loadEnteredAsPlates: true, reps: 10, durationSec: null })
    expect(toInput(values, barbell)).toEqual({ load: '40', plates: true, reps: '10', duration: '' })
  })

  it('carga total fica como digitada e aceita vírgula', () => {
    expect(fromInput({ load: '22,5', plates: false, reps: '12', duration: '' }, barbell)).toMatchObject({
      loadKg: 22.5,
      loadEnteredAsPlates: false,
    })
  })

  it('anilhas são ignoradas sem barra cadastrada', () => {
    expect(fromInput({ load: '40', plates: true, reps: '10', duration: '' }, machine)).toMatchObject({
      loadKg: 40,
      loadEnteredAsPlates: false,
    })
  })

  it('série por tempo guarda segundos e não guarda reps', () => {
    expect(fromInput({ load: '', plates: false, reps: '12', duration: '45' }, plank)).toEqual({
      loadKg: null,
      loadEnteredAsPlates: false,
      reps: null,
      durationSec: 45,
    })
  })
})

describe('isValidSet', () => {
  it('exige reps ou tempo positivos', () => {
    expect(isValidSet({ loadKg: 20, reps: 0, durationSec: null, loadEnteredAsPlates: false }, barbell)).toBe(false)
    expect(isValidSet({ loadKg: null, reps: 8, durationSec: null, loadEnteredAsPlates: false }, pullup)).toBe(true)
    expect(isValidSet({ loadKg: null, reps: null, durationSec: null, loadEnteredAsPlates: false }, plank)).toBe(false)
    expect(isValidSet({ loadKg: -5, reps: 8, durationSec: null, loadEnteredAsPlates: false }, barbell)).toBe(false)
  })
})

describe('formatSet', () => {
  const v = (loadKg: number | null, reps: number | null, durationSec: number | null = null) => ({
    loadKg,
    reps,
    durationSec,
    loadEnteredAsPlates: false,
  })
  it('mostra cada tipo de exercício', () => {
    expect(formatSet(v(22.5, 10), barbell)).toBe('22,5 kg × 10')
    expect(formatSet(v(null, 8), pullup)).toBe('8 reps')
    expect(formatSet(v(10, 8), pullup)).toBe('+10 kg × 8')
    expect(formatSet(v(null, null, 45), plank)).toBe('45 s')
    expect(formatSet(v(30, null), machine)).toBe('30 kg × 12')
  })
})
