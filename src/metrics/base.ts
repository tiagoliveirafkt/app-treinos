import type { BodyMeasurement, Exercise, SetEntry } from '../db/types.ts'
import { dayKey } from '../domain/dates.ts'
import { effectiveReps } from '../domain/sets.ts'
import type { BodyweightAt, ItemBundle, SessionBundle } from './types.ts'

type ExerciseLike = Pick<Exercise, 'measureType' | 'defaultReps' | 'usesBodyweight' | 'barWeightKg'>

/** Séries que entram nos cálculos: nunca aquecimento, nunca exercício pulado. */
export function workSets(it: Pick<ItemBundle, 'item' | 'sets'>): SetEntry[] {
  return it.item.skipped ? [] : it.sets.filter((s) => !s.isWarmup)
}

export function warmupSets(it: Pick<ItemBundle, 'item' | 'sets'>): SetEntry[] {
  return it.item.skipped ? [] : it.sets.filter((s) => s.isWarmup)
}

/** Exercícios que contam: não pulados e com pelo menos uma série válida. */
export const doneItems = (b: SessionBundle) => b.items.filter((it) => workSets(it).length > 0)

/**
 * Peso corporal numa data: a medição mais recente até aquele dia; se só há medições
 * depois, a mais antiga delas (melhor que ignorar o peso); null se nunca foi medido.
 */
export function bodyweightLookup(
  measurements: Pick<BodyMeasurement, 'date' | 'weightKg' | 'deletedAt'>[],
): BodyweightAt {
  const weights = measurements
    .filter((m) => m.deletedAt === null && m.weightKg !== null && m.weightKg > 0)
    .map((m) => ({ day: dayKey(m.date), kg: m.weightKg! }))
    .sort((a, b) => a.day.localeCompare(b.day))
  return (iso) => {
    if (weights.length === 0) return null
    const day = dayKey(iso)
    let found = weights[0].kg
    for (const w of weights) if (w.day <= day) found = w.kg
    return found
  }
}

/** C_ef: carga total, ou carga extra + peso corporal em exercícios de peso corporal. */
export function effectiveLoad(set: Pick<SetEntry, 'loadKg'>, e: ExerciseLike, bodyweight: number | null): number {
  return (set.loadKg ?? 0) + (e.usesBodyweight ? (bodyweight ?? 0) : 0)
}

/** Reps da série (null em carga e reps = reps padrão; série por tempo = 0). */
export const repsOf = (set: Pick<SetEntry, 'reps'>, e: ExerciseLike) => effectiveReps(set, e) ?? 0

/** V = C_ef × reps. */
export function setVolume(set: Pick<SetEntry, 'loadKg' | 'reps'>, e: ExerciseLike, bodyweight: number | null): number {
  return effectiveLoad(set, e, bodyweight) * repsOf(set, e)
}

/** 1RM estimado (Epley), só com reps de 1 a 12 e carga positiva. */
export function epley(load: number, reps: number): number | null {
  if (!(load > 0) || reps < 1 || reps > 12) return null
  return load * (1 + reps / 30)
}

export function set1RM(set: Pick<SetEntry, 'loadKg' | 'reps'>, e: ExerciseLike, bodyweight: number | null): number | null {
  if (e.measureType === 'time') return null
  return epley(effectiveLoad(set, e, bodyweight), repsOf(set, e))
}

export function sumVolume(sets: Pick<SetEntry, 'loadKg' | 'reps'>[], e: ExerciseLike, bodyweight: number | null): number {
  return sets.reduce((v, s) => v + setVolume(s, e, bodyweight), 0)
}

export function itemVolume(it: ItemBundle, bodyweight: number | null): number {
  return sumVolume(workSets(it), it.exercise, bodyweight)
}

export function sessionVolume(b: SessionBundle, bodyweight: number | null): number {
  return b.items.reduce((v, it) => v + itemVolume(it, bodyweight), 0)
}

export const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

/** Variação relativa (0,12 = +12%); null sem base de comparação. */
export function change(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous <= 0) return null
  return current / previous - 1
}
