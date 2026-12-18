import { describe, expect, it } from 'vitest'
import { bench, plank, pullup, session } from './fixtures.ts'
import { suggestGoal } from './goal.ts'

const last = (exercise: typeof bench, sets: Parameters<typeof session>[1][number]['sets'], effort: 'easy' | 'ok' | 'hard' | null, increaseNext = false) => ({
  sets: session('2026-03-01T10:00:00Z', [{ exercise, sets }]).items[0].sets,
  effort,
  increaseNext,
})

describe('sugestão de meta', () => {
  it('🆙 marcado: +2,5 kg na série mais pesada', () => {
    const goal = suggestGoal(last(bench, [[20, 15, 'w'], [60, 12], [65, 10]], 'hard', true), bench)
    expect(goal).toMatchObject({ reason: 'increase_next', values: { loadKg: 67.5, reps: 10 } })
  })

  it('todas as séries nas reps e esforço fácil: sobe a carga', () => {
    expect(suggestGoal(last(bench, [[60, 12], [60, null]], 'easy'), bench)).toMatchObject({ reason: 'easy', values: { loadKg: 62.5, reps: 12 } })
  })

  it('não sugere se alguma série ficou abaixo das reps ou o esforço não foi fácil', () => {
    expect(suggestGoal(last(bench, [[60, 12], [60, 10]], 'easy'), bench)).toBeNull()
    expect(suggestGoal(last(bench, [[60, 12], [60, 12]], 'ok'), bench)).toBeNull()
    expect(suggestGoal(null, bench)).toBeNull()
    expect(suggestGoal(last(bench, [[20, 15, 'w']], null, true), bench)).toBeNull()
  })

  it('sem carga: +1 rep; por tempo: +5 s', () => {
    expect(suggestGoal(last(pullup, [[null, 8], [null, 7]], null, true), pullup)).toMatchObject({ values: { loadKg: null, reps: 9 } })
    expect(suggestGoal(last(pullup, [[5, 6]], null, true), pullup)).toMatchObject({ values: { loadKg: 5, reps: 7 } })
    expect(suggestGoal(last(plank, [{ durationSec: 45 }, { durationSec: 60 }], 'easy'), plank)).toMatchObject({
      values: { durationSec: 65, reps: null },
    })
  })
})
