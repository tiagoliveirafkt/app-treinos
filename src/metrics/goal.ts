import type { Effort, Exercise, SetEntry } from '../db/types.ts'
import type { SetValues } from '../domain/sets.ts'
import { repsOf } from './base.ts'

type ExerciseLike = Pick<Exercise, 'measureType' | 'defaultReps' | 'usesBodyweight' | 'barWeightKg'>

/** Passos da meta: +2,5 kg em carga e reps, +1 rep em reps, +5 s em tempo. */
export const GOAL_LOAD_STEP_KG = 2.5
export const GOAL_REPS_STEP = 1
export const GOAL_TIME_STEP_SEC = 5

export interface GoalSuggestion {
  values: SetValues
  reason: 'increase_next' | 'easy'
}

/**
 * Sugestão de meta a partir do último registro: se marcou "subir carga", ou se todas as
 * séries atingiram as reps com esforço fácil, sobe a melhor série da última vez
 * (+2,5 kg; sem carga, +1 rep; por tempo, +5 s). Caso contrário, null.
 */
export function suggestGoal(
  last: { sets: SetEntry[]; effort: Effort | null; increaseNext: boolean } | null,
  e: ExerciseLike,
): GoalSuggestion | null {
  if (!last) return null
  const work = last.sets.filter((s) => !s.isWarmup)
  if (work.length === 0) return null
  const allReached = e.measureType === 'time' || work.every((s) => repsOf(s, e) >= e.defaultReps)
  const reason = last.increaseNext ? 'increase_next' : allReached && last.effort === 'easy' ? 'easy' : null
  if (!reason) return null

  // Melhor série: a mais pesada; empate, a de mais reps (ou mais tempo).
  const top = [...work].sort(
    (a, b) =>
      (b.loadKg ?? 0) - (a.loadKg ?? 0) ||
      (e.measureType === 'time' ? (b.durationSec ?? 0) - (a.durationSec ?? 0) : repsOf(b, e) - repsOf(a, e)),
  )[0]
  const base: SetValues = {
    loadKg: top.loadKg,
    reps: e.measureType === 'time' ? null : repsOf(top, e),
    durationSec: top.durationSec,
    loadEnteredAsPlates: top.loadEnteredAsPlates,
  }

  if (e.measureType === 'time') {
    return { reason, values: { ...base, durationSec: (top.durationSec ?? 0) + GOAL_TIME_STEP_SEC } }
  }
  if (e.measureType === 'load_reps' && top.loadKg !== null && top.loadKg > 0) {
    return { reason, values: { ...base, loadKg: top.loadKg + GOAL_LOAD_STEP_KG } }
  }
  return { reason, values: { ...base, reps: (base.reps ?? 0) + GOAL_REPS_STEP } }
}
