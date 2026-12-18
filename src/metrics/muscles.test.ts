import { describe, expect, it } from 'vitest'
import { coreDistribution } from './core.ts'
import { bench, crunch, plank, pulldown, session } from './fixtures.ts'
import { setsByMuscle, weeklySetsByMuscle } from './muscles.ts'

const local = (y: number, m: number, d: number) => new Date(y, m - 1, d, 18).toISOString()
const today = new Date(2026, 11, 18, 12)

describe('séries por grupo muscular', () => {
  it('principal conta 1 e secundário 0,5; aquecimento e pulado não contam', () => {
    const totals = setsByMuscle([
      session(local(2026, 12, 14), [
        { exercise: bench, sets: [[20, 15, 'w'], [60, 10], [60, 10]] },
        { exercise: pulldown, sets: [[50, 10]], skipped: true },
      ]),
    ])
    expect(Object.fromEntries(totals)).toEqual({ peito: 2, triceps: 1, ombro: 1 })
  })

  it('semana atual e média semanal no período', () => {
    const rows = weeklySetsByMuscle(
      [
        session(local(2026, 12, 1), [{ exercise: pulldown, sets: [[50, 10], [50, 10], [50, 10], [50, 10]] }]),
        session(local(2026, 12, 15), [{ exercise: pulldown, sets: [[50, 10], [50, 10]] }]),
        session(local(2026, 10, 1), [{ exercise: bench, sets: [[60, 10]] }]), // fora do período
      ],
      today,
      4,
    )
    expect(rows).toEqual([
      { muscle: 'costas', thisWeek: 2, average: 6 / 4 },
      { muscle: 'biceps', thisWeek: 1, average: 3 / 4 },
    ])
  })
})

describe('core por categoria', () => {
  it('séries nos últimos 14 dias, todas as categorias aparecem', () => {
    const dist = coreDistribution(
      [
        session(local(2026, 12, 10), [{ exercise: crunch, sets: [[null, 20], [null, 20]] }, { exercise: plank, sets: [{ durationSec: 60 }] }]),
        session(local(2026, 11, 1), [{ exercise: crunch, sets: [[null, 20]] }]),
      ],
      today,
    )
    expect(dist).toEqual([
      { category: 'isometric', sets: 1 },
      { category: 'long_lever', sets: 0 },
      { category: 'obliques', sets: 0 },
      { category: 'classic', sets: 2 },
    ])
  })
})
