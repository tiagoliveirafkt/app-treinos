import type { Exercise, SetEntry } from '../db/types.ts'
import { repsOf, set1RM, sumVolume } from './base.ts'

export type RecordKind = 'load' | 'reps' | 'oneRm' | 'duration' | 'volume'

export const RECORD_LABELS: Record<RecordKind, string> = {
  load: 'maior carga',
  reps: 'mais reps com essa carga',
  oneRm: 'maior 1RM estimado',
  duration: 'maior tempo',
  volume: 'maior volume numa sessão',
}

/** Recordes pessoais de um exercício até certo momento. */
export interface ExerciseRecords {
  /** Sessões já contadas (sem nenhuma, nada é recorde: é a primeira vez). */
  sessions: number
  /** Maior `loadKg` (carga total, ou carga extra em peso corporal). */
  maxLoad: number | null
  /** Mais reps já feitas com cada carga (`loadKg`, 0 = sem carga). */
  repsByLoad: Map<number, number>
  max1RM: number | null
  maxDuration: number | null
  maxSessionVolume: number | null
}

export const emptyRecords = (): ExerciseRecords => ({
  sessions: 0,
  maxLoad: null,
  repsByLoad: new Map(),
  max1RM: null,
  maxDuration: null,
  maxSessionVolume: null,
})

type ExerciseLike = Pick<Exercise, 'measureType' | 'defaultReps' | 'usesBodyweight' | 'barWeightKg'>
/** O que importa de uma série para os recordes (serve para a série que está sendo salva). */
export type SetLike = Pick<SetEntry, 'loadKg' | 'reps' | 'durationSec'>

const max = (a: number | null, b: number | null) => (b === null ? a : a === null ? b : Math.max(a, b))
const loadKey = (s: SetLike) => s.loadKg ?? 0

function addSet(rec: ExerciseRecords, s: SetLike, e: ExerciseLike, bw: number | null): void {
  if (s.loadKg !== null && s.loadKg > 0) rec.maxLoad = max(rec.maxLoad, s.loadKg)
  if (e.measureType !== 'time') {
    const reps = repsOf(s, e)
    rec.repsByLoad.set(loadKey(s), Math.max(rec.repsByLoad.get(loadKey(s)) ?? 0, reps))
  }
  rec.max1RM = max(rec.max1RM, set1RM(s, e, bw))
  if (e.measureType === 'time') rec.maxDuration = max(rec.maxDuration, s.durationSec)
}

/** Soma uma sessão do exercício (séries válidas) aos recordes, sem mudar o original. */
export function addSession(rec: ExerciseRecords, sets: SetLike[], e: ExerciseLike, bw: number | null): ExerciseRecords {
  if (sets.length === 0) return rec
  const next: ExerciseRecords = { ...rec, repsByLoad: new Map(rec.repsByLoad), sessions: rec.sessions + 1 }
  for (const s of sets) addSet(next, s, e, bw)
  next.maxSessionVolume = max(next.maxSessionVolume, sumVolume(sets, e, bw) || null)
  return next
}

/**
 * Recordes que uma série bate em relação ao histórico: maior carga, mais reps com a
 * mesma carga, maior 1RM estimado ou maior tempo. Sem histórico, nada é recorde.
 */
export function setRecordKinds(s: SetLike, e: ExerciseLike, bw: number | null, rec: ExerciseRecords): RecordKind[] {
  if (rec.sessions === 0) return []
  const kinds: RecordKind[] = []
  if (s.loadKg !== null && s.loadKg > 0 && rec.maxLoad !== null && s.loadKg > rec.maxLoad) kinds.push('load')
  if (e.measureType !== 'time') {
    const best = rec.repsByLoad.get(loadKey(s))
    if (best !== undefined && repsOf(s, e) > best) kinds.push('reps')
  }
  const oneRm = set1RM(s, e, bw)
  if (oneRm !== null && rec.max1RM !== null && oneRm > rec.max1RM + 1e-9) kinds.push('oneRm')
  if (e.measureType === 'time' && s.durationSec !== null && rec.maxDuration !== null && s.durationSec > rec.maxDuration) {
    kinds.push('duration')
  }
  return kinds
}

/**
 * Recordes batidos por uma sessão inteira do exercício: cada série é comparada com o
 * histórico mais as séries anteriores do mesmo dia (a mesma marca não conta duas vezes),
 * e o volume do dia com o maior volume anterior.
 */
export function sessionRecordKinds(sets: SetLike[], e: ExerciseLike, bw: number | null, prior: ExerciseRecords): RecordKind[] {
  if (prior.sessions === 0 || sets.length === 0) return []
  const kinds = new Set<RecordKind>()
  let running: ExerciseRecords = { ...prior, repsByLoad: new Map(prior.repsByLoad) }
  for (const s of sets) {
    for (const k of setRecordKinds(s, e, bw, running)) kinds.add(k)
    running = { ...running, repsByLoad: new Map(running.repsByLoad) }
    addSet(running, s, e, bw)
  }
  const volume = sumVolume(sets, e, bw)
  if (prior.maxSessionVolume !== null && volume > prior.maxSessionVolume) kinds.add('volume')
  const order: RecordKind[] = ['load', 'reps', 'oneRm', 'duration', 'volume']
  return order.filter((k) => kinds.has(k))
}

/**
 * Aviso de recorde ao salvar uma série: compara com o histórico anterior mais as séries
 * válidas já feitas hoje. Aquecimento e primeira vez no exercício nunca são recorde.
 */
export function newSetRecordKinds(
  s: SetLike & { isWarmup: boolean },
  today: (SetLike & { isWarmup: boolean })[],
  e: ExerciseLike,
  bw: number | null,
  prior: ExerciseRecords,
): RecordKind[] {
  if (s.isWarmup || prior.sessions === 0) return []
  const withToday = addSession(prior, today.filter((t) => !t.isWarmup), e, bw)
  return setRecordKinds(s, e, bw, withToday).filter((k) => k !== 'volume')
}
