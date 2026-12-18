import { describe, expect, it } from 'vitest'
import { exerciseBests, exerciseHistory, exerciseSummaries, groupRecords, recordsSince } from './exercise.ts'
import { bench, bodyweight, plank, pullup, session } from './fixtures.ts'

describe('histórico do exercício', () => {
  const bundles = [
    session('2026-03-09T18:00:00Z', [{ exercise: bench, sets: [[20, 15, 'w'], [65, 10], [65, 8]], effort: 'hard' }], { id: 'b' }),
    session('2026-03-02T18:00:00Z', [{ exercise: bench, sets: [[60, 12], [60, 12]] }], { id: 'a' }),
    session('2026-03-05T18:00:00Z', [{ exercise: bench, sets: [[60, 12]] }], { id: 'skip' }),
    session('2026-03-07T18:00:00Z', [{ exercise: pullup, sets: [[null, 8]] }]),
  ]
  bundles[2].items[0].item.skipped = true
  const points = exerciseHistory(bundles, bench.id, bodyweight(80))

  it('uma linha por sessão com séries válidas, da mais antiga para a mais nova', () => {
    expect(points.map((p) => p.sessionId)).toEqual(['a', 'b'])
    expect(points[1]).toMatchObject({ workSets: 2, totalReps: 18, maxReps: 10, maxLoad: 65, volume: 65 * 18, effort: 'hard' })
    expect(points[1].max1RM).toBeCloseTo(65 * (1 + 10 / 30))
    expect(points[1].sets).toHaveLength(3) // o aquecimento aparece na lista, mas não nos números
  })

  it('recordes com a data em que foram feitos', () => {
    const bests = exerciseBests(points, 'load_reps', 12)
    expect(bests.maxLoad).toMatchObject({ value: 65, sessionId: 'b' })
    expect(bests.maxSessionVolume).toMatchObject({ value: 60 * 24, sessionId: 'a' })
    expect(bests.maxReps).toMatchObject({ value: 12, sessionId: 'a' })
    expect(bests.repsByLoad).toEqual([
      { loadKg: 65, reps: 10, date: '2026-03-09T18:00:00Z' },
      { loadKg: 60, reps: 12, date: '2026-03-02T18:00:00Z' },
    ])
  })

  it('isometria: maior tempo e tempo total', () => {
    const hold = exerciseHistory(
      [session('2026-03-02T18:00:00Z', [{ exercise: plank, sets: [{ durationSec: 40 }, { durationSec: 55 }] }])],
      plank.id,
      bodyweight(80),
    )
    expect(hold[0]).toMatchObject({ maxDuration: 55, totalDuration: 95, maxReps: null, volume: 0 })
    expect(exerciseBests(hold, 'time', 12).maxDuration).toMatchObject({ value: 55 })
  })
})

describe('resumo por exercício e recordes no período', () => {
  const bundles = [
    session('2026-01-10T18:00:00Z', [{ exercise: bench, sets: [[60, 10]] }]),
    session('2026-03-02T18:00:00Z', [{ exercise: bench, sets: [[60, 10]] }, { exercise: pullup, sets: [[null, 6]] }]),
    session('2026-03-09T18:00:00Z', [{ exercise: bench, sets: [[70, 8]] }, { exercise: pullup, sets: [[null, 8]] }], { id: 'last' }),
    session('2026-03-05T18:00:00Z', [{ exercise: plank, sets: [{ durationSec: 60 }] }]),
  ]

  it('exercícios do período com o primeiro e o último valor do indicador principal', () => {
    const rows = exerciseSummaries(bundles, bodyweight(80), '2026-03-01T00:00:00Z')
    expect(rows.map((r) => [r.exercise.id, r.metric, r.sessions])).toEqual([
      ['Barra fixa', 'reps', 2],
      ['Supino', 'oneRm', 2],
      ['Prancha', 'time', 1],
    ])
    expect(rows[0]).toMatchObject({ first: 6, last: 8 })
    expect(rows[1].last).toBeCloseTo(70 * (1 + 8 / 30))
    expect(rows[2]).toMatchObject({ first: 60, last: 60 })
  })

  it('recordes alcançados no período, sem contar a primeira vez', () => {
    const recs = recordsSince(bundles, bodyweight(80), '2026-03-01T00:00:00Z')
    expect(recs.map((r) => [r.exercise.id, r.kind, r.best.sessionId])).toEqual([
      ['Supino', 'maxLoad', 'last'],
      ['Supino', 'max1RM', 'last'],
      ['Barra fixa', 'max1RM', 'last'],
      ['Barra fixa', 'maxSessionVolume', 'last'], // 8 × 80 kg contra 6 × 80 kg
      ['Barra fixa', 'maxReps', 'last'],
    ])
    expect(groupRecords(recs).map((g) => [g.exercise.id, g.kinds.length])).toEqual([
      ['Supino', 2],
      ['Barra fixa', 3],
    ])
  })
})
