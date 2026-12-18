import { addDays, startOfWeek } from '../domain/dates.ts'
import { workSets } from './base.ts'
import type { SessionBundle } from './types.ts'

/** Peso de um músculo secundário na contagem de séries. */
export const SECONDARY_WEIGHT = 0.5

/** Séries válidas por grupo: o principal conta 1, cada secundário 0,5. */
export function setsByMuscle(bundles: SessionBundle[]): Map<string, number> {
  const total = new Map<string, number>()
  const add = (m: string, n: number) => total.set(m, (total.get(m) ?? 0) + n)
  for (const b of bundles) {
    for (const it of b.items) {
      const n = workSets(it).length
      if (n === 0) continue
      add(it.exercise.primaryMuscle, n)
      for (const m of it.exercise.secondaryMuscles) if (m !== it.exercise.primaryMuscle) add(m, n * SECONDARY_WEIGHT)
    }
  }
  return total
}

/**
 * Séries por grupo na semana atual e média semanal nas últimas `weeks` semanas
 * (incluindo a atual), da maior média para a menor.
 */
export function weeklySetsByMuscle(
  bundles: SessionBundle[],
  today: Date,
  weeks: number,
): { muscle: string; thisWeek: number; average: number }[] {
  const weekStart = startOfWeek(today).getTime()
  const rangeStart = addDays(startOfWeek(today), -7 * (weeks - 1)).getTime()
  const inRange = bundles.filter((b) => new Date(b.session.startedAt).getTime() >= rangeStart)
  const thisWeek = setsByMuscle(inRange.filter((b) => new Date(b.session.startedAt).getTime() >= weekStart))
  const total = setsByMuscle(inRange)
  return [...total]
    .map(([muscle, n]) => ({ muscle, thisWeek: thisWeek.get(muscle) ?? 0, average: n / weeks }))
    .sort((a, b) => b.average - a.average || a.muscle.localeCompare(b.muscle))
}
