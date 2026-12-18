/** Montagem de sessões de exemplo para os testes de `metrics/`. Não é usado pelo app. */
import { newRow } from '../db/rows.ts'
import { exerciseDefaults } from '../db/seed.ts'
import type { Effort, Exercise, ExerciseData, SessionBlock, SetEntryData } from '../db/types.ts'
import type { ItemBundle, SessionBundle } from './types.ts'

const T = '2026-01-01T00:00:00.000Z'

export function exercise(name: string, data: Partial<ExerciseData> = {}): Exercise {
  return { ...newRow({ ...exerciseDefaults(), name, ...data }, T), id: name }
}

export const bench = exercise('Supino', { primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], barWeightKg: 20 })
export const pulldown = exercise('Puxada', { primaryMuscle: 'costas', secondaryMuscles: ['biceps'] })
export const pullup = exercise('Barra fixa', { primaryMuscle: 'costas', measureType: 'reps', usesBodyweight: true })
export const plank = exercise('Prancha', { primaryMuscle: 'core', measureType: 'time', usesBodyweight: true, coreCategory: 'isometric' })
export const crunch = exercise('Abdominal', { primaryMuscle: 'core', measureType: 'reps', coreCategory: 'classic' })

/** Série: [carga, reps] ou objeto; `w` marca aquecimento. */
export type SetSpec = Partial<SetEntryData> | [number | null, number | null] | [number | null, number | null, 'w']

export interface ItemSpec {
  exercise: Exercise
  sets: SetSpec[]
  skipped?: boolean
  block?: SessionBlock
  effort?: Effort | null
  increaseNext?: boolean
  note?: string | null
}

let seq = 0

/**
 * Sessão com início em `startedAt`; cada série é salva 2 min depois da anterior
 * (a primeira 2 min depois do início), salvo `loggedAt` explícito.
 */
export function session(
  startedAt: string,
  items: ItemSpec[],
  opts: { templateId?: string | null; name?: string; id?: string } = {},
): SessionBundle {
  const id = opts.id ?? `s${++seq}`
  const start = new Date(startedAt).getTime()
  let minute = 0
  const s = {
    ...newRow(
      { templateId: opts.templateId ?? null, name: opts.name ?? 'Treino', startedAt, finishedAt: null, location: 'gym' as const, note: null },
      startedAt,
    ),
    id,
  }
  const bundles: ItemBundle[] = items.map((spec, i) => {
    const item = {
      ...newRow(
        {
          sessionId: id,
          exerciseId: spec.exercise.id,
          order: i,
          skipped: spec.skipped ?? false,
          block: spec.block ?? 'main',
          supersetGroup: null,
          suggested: false,
          effort: spec.effort ?? null,
          increaseNext: spec.increaseNext ?? false,
          note: spec.note ?? null,
          machineSetting: null,
        },
        startedAt,
      ),
      id: `${id}-i${i}`,
    }
    const sets = spec.sets.map((raw, order) => {
      const data: Partial<SetEntryData> = Array.isArray(raw)
        ? { loadKg: raw[0], reps: raw[1], isWarmup: raw[2] === 'w' }
        : raw
      minute += 2
      return newRow(
        {
          sessionExerciseId: item.id,
          order,
          isWarmup: false,
          reps: null,
          loadKg: null,
          loadEnteredAsPlates: false,
          durationSec: null,
          restSec: null,
          loggedAt: new Date(start + minute * 60_000).toISOString(),
          ...data,
        },
        startedAt,
      )
    })
    return { item, exercise: spec.exercise, sets }
  })
  return { session: s, items: bundles }
}

export const noBodyweight = () => null
export const bodyweight = (kg: number) => () => kg
