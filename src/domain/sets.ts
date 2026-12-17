import type { Effort, Exercise, SetEntry, SetEntryData } from '../db/types.ts'
import { formatDecimal, parseDecimal } from './numbers.ts'

type ExerciseLike = Pick<Exercise, 'measureType' | 'defaultReps' | 'usesBodyweight' | 'barWeightKg'>

/** Valores de uma série, como guardados (carga sempre total). */
export type SetValues = Pick<SetEntryData, 'loadKg' | 'reps' | 'durationSec' | 'loadEnteredAsPlates'>

/** O que o formulário mostra: texto livre enquanto o usuário digita. */
export interface SetInput {
  load: string // total ou só anilhas, conforme `plates`
  plates: boolean
  reps: string
  duration: string
}

export const EFFORTS: Record<Effort, string> = { easy: 'Fácil', ok: 'Ok', hard: 'Difícil' }

export const showsLoad = (e: ExerciseLike) => e.measureType === 'load_reps' || e.usesBodyweight
export const showsReps = (e: ExerciseLike) => e.measureType !== 'time'
export const showsDuration = (e: ExerciseLike) => e.measureType === 'time'
/** Só faz sentido digitar anilhas se o exercício tem barra cadastrada. */
export const canEnterPlates = (e: ExerciseLike) => e.measureType === 'load_reps' && (e.barWeightKg ?? 0) > 0

/** Reps efetivas: null em carga e reps significa o padrão do exercício. */
export function effectiveReps(set: Pick<SetEntry, 'reps'>, e: ExerciseLike): number | null {
  if (set.reps !== null) return set.reps
  return e.measureType === 'load_reps' ? e.defaultReps : null
}

const sameValues = (a: SetValues, b: SetValues) =>
  a.loadKg === b.loadKg && a.reps === b.reps && a.durationSec === b.durationSec

const pick = (s: SetEntry, e: ExerciseLike): SetValues => ({
  loadKg: s.loadKg,
  reps: effectiveReps(s, e),
  durationSec: s.durationSec,
  loadEnteredAsPlates: s.loadEnteredAsPlates,
})

/**
 * Valores pré-preenchidos para a próxima série (aquecimento não conta).
 * - Enquanto as séries de hoje repetem as da última vez, segue a série seguinte da última vez
 *   (respeita pirâmides).
 * - Se o usuário mudou algo hoje, repete a última série de hoje.
 * - Sem histórico: reps padrão e sem carga.
 */
export function prefillNextSet(today: SetEntry[], last: SetEntry[], e: ExerciseLike): SetValues {
  const work = (sets: SetEntry[]) => sets.filter((s) => !s.isWarmup).sort((a, b) => a.order - b.order)
  const todayWork = work(today)
  const lastWork = work(last)
  const k = todayWork.length
  const followingLast = todayWork.every((s, i) => lastWork[i] && sameValues(pick(s, e), pick(lastWork[i], e)))
  if (followingLast && lastWork[k]) return pick(lastWork[k], e)
  if (k > 0) return pick(todayWork[k - 1], e)
  return {
    loadKg: null,
    reps: showsReps(e) ? e.defaultReps : null,
    durationSec: null,
    loadEnteredAsPlates: false,
  }
}

/** Valores guardados → texto do formulário (anilhas = total − barra). */
export function toInput(v: SetValues, e: ExerciseLike): SetInput {
  const plates = v.loadEnteredAsPlates && canEnterPlates(e)
  const load = v.loadKg !== null && plates ? v.loadKg - e.barWeightKg! : v.loadKg
  return {
    load: formatDecimal(load),
    plates,
    reps: v.reps === null ? '' : String(v.reps),
    duration: v.durationSec === null ? '' : String(v.durationSec),
  }
}

/** Texto do formulário → valores guardados (anilhas + barra = total). */
export function fromInput(input: SetInput, e: ExerciseLike): SetValues {
  const load = showsLoad(e) ? parseDecimal(input.load) : null
  const plates = input.plates && canEnterPlates(e) && load !== null
  const reps = showsReps(e) ? parseDecimal(input.reps) : null
  const duration = showsDuration(e) ? parseDecimal(input.duration) : null
  return {
    loadKg: load === null ? null : plates ? load + e.barWeightKg! : load,
    loadEnteredAsPlates: plates,
    reps: reps === null ? null : Math.round(reps),
    durationSec: duration === null ? null : Math.round(duration),
  }
}

/** A série pode ser salva? Reps ou tempo precisam ser positivos; carga não pode ser negativa. */
export function isValidSet(v: SetValues, e: ExerciseLike): boolean {
  if (v.loadKg !== null && v.loadKg < 0) return false
  if (showsReps(e) && !(v.reps && v.reps > 0)) return false
  if (showsDuration(e) && !(v.durationSec && v.durationSec > 0)) return false
  return true
}

/** "22,5 kg × 10", "+10 kg × 8", "8 reps", "45 s". */
export function formatSet(s: SetValues, e: ExerciseLike): string {
  const reps = effectiveReps(s, e)
  const load = s.loadKg !== null && s.loadKg !== 0 ? formatDecimal(s.loadKg) : null
  if (e.measureType === 'time') {
    const time = `${s.durationSec ?? 0} s`
    return load ? `${time} · +${load} kg` : time
  }
  if (e.usesBodyweight) return load ? `+${load} kg × ${reps}` : `${reps} reps`
  if (e.measureType === 'load_reps' && load) return `${load} kg × ${reps}`
  return `${reps} reps`
}
