import type { TemplateExercise } from '../db/types.ts'
import { change, doneItems, itemVolume, mean, repsOf, set1RM, sessionVolume, warmupSets, workSets } from './base.ts'
import { addSession, emptyRecords, sessionRecordKinds, type ExerciseRecords, type RecordKind } from './records.ts'
import type { BodyweightAt, ItemBundle, SessionBundle } from './types.ts'

// ---------- Intensidade ----------

export type IntensityLevel = 'light' | 'normal' | 'intense'

export const INTENSITY_LABELS: Record<IntensityLevel, string> = { light: 'leve', normal: 'normal', intense: 'intenso' }

/** Quantas sessões anteriores da mesma ficha formam a média da intensidade. */
export const INTENSITY_WINDOW = 5

/** Volume ÷ média das últimas sessões da ficha: abaixo de 0,9 leve, até 1,1 normal, acima intenso. */
export function intensity(volume: number, previousVolumes: number[]): { ratio: number; level: IntensityLevel } | null {
  const avg = mean(previousVolumes.filter((v) => v > 0))
  if (avg === null || avg <= 0) return null
  const ratio = volume / avg
  return { ratio, level: ratio < 0.9 ? 'light' : ratio <= 1.1 ? 'normal' : 'intense' }
}

// ---------- Contexto ----------

/** Histórico necessário para as estatísticas de uma sessão, montado por `sessionContext`. */
export interface SessionContext {
  bodyweightAt: BodyweightAt
  /** Última sessão da mesma ficha antes desta (com séries), ou null. */
  previous: SessionBundle | null
  /** Até `INTENSITY_WINDOW` sessões anteriores da mesma ficha, mais recente primeiro. */
  recent: SessionBundle[]
  /** Exercícios da ficha (para os desvios); null em treino livre. */
  templateItems: Pick<TemplateExercise, 'exerciseId' | 'order'>[] | null
  /** Recordes de cada exercício antes desta sessão. */
  priorRecords: (exerciseId: string) => ExerciseRecords
}

/**
 * Monta o contexto de `target` a partir de todas as sessões (`all`, qualquer ordem).
 * Só contam sessões que começaram antes dela.
 */
export function sessionContext(
  target: SessionBundle,
  all: SessionBundle[],
  bodyweightAt: BodyweightAt,
  templateItems: Pick<TemplateExercise, 'exerciseId' | 'order'>[] | null,
): SessionContext {
  const before = all
    .filter((b) => b.session.id !== target.session.id && b.session.startedAt < target.session.startedAt)
    .sort((a, b) => b.session.startedAt.localeCompare(a.session.startedAt))
  const templateId = target.session.templateId
  const sameTemplate = templateId ? before.filter((b) => b.session.templateId === templateId && doneItems(b).length > 0) : []
  const cache = new Map<string, ExerciseRecords>()
  return {
    bodyweightAt,
    previous: sameTemplate[0] ?? null,
    recent: sameTemplate.slice(0, INTENSITY_WINDOW),
    templateItems,
    priorRecords: (exerciseId) => {
      let rec = cache.get(exerciseId)
      if (!rec) {
        rec = recordsBefore(before, exerciseId, bodyweightAt)
        cache.set(exerciseId, rec)
      }
      return rec
    },
  }
}

/** Recordes de um exercício somando as sessões dadas (do mais antigo ao mais novo). */
export function recordsBefore(sessions: SessionBundle[], exerciseId: string, bodyweightAt: BodyweightAt): ExerciseRecords {
  let rec = emptyRecords()
  const chronological = [...sessions].sort((a, b) => a.session.startedAt.localeCompare(b.session.startedAt))
  for (const b of chronological) {
    const items = b.items.filter((it) => it.exercise.id === exerciseId)
    if (items.length === 0) continue
    const sets = items.flatMap(workSets)
    rec = addSession(rec, sets, items[0].exercise, bodyweightAt(b.session.startedAt))
  }
  return rec
}

// ---------- Estatísticas da sessão ----------

export interface ExerciseSummary {
  exerciseId: string
  name: string
  sets: number
  reps: number
  volume: number
  max1RM: number | null
}

export interface ExerciseComparison extends ExerciseSummary {
  /** Variações relativas contra a última sessão da ficha; null se o exercício não estava nela. */
  volumeChange: number | null
  setsChange: number | null
  repsChange: number | null
  max1RMChange: number | null
}

export interface Deviations {
  skipped: string[]
  swapped: { from: string; to: string }[]
  added: string[]
  removed: string[]
}

export interface SessionStats {
  volume: number
  workSets: number
  warmupSets: number
  totalReps: number
  /** Do início ao último `loggedAt` de série válida; null sem séries. */
  durationMs: number | null
  /** kg por minuto. */
  density: number | null
  volumeByMuscle: { muscle: string; volume: number }[]
  exercises: ExerciseComparison[]
  /** Variação geral contra a última sessão da ficha. */
  vsPrevious: { volume: number | null; sets: number | null; reps: number | null } | null
  intensity: { ratio: number; level: IntensityLevel } | null
  records: { exerciseId: string; name: string; kinds: RecordKind[] }[]
  /** Queda de reps entre a primeira e a última série com a mesma carga (−0,25 = caiu 25%). */
  fatigue: { byExercise: { exerciseId: string; name: string; drop: number }[]; average: number | null }
  /** Intervalo médio entre séries seguidas e descanso médio cronometrado, em segundos. */
  pace: { avgIntervalSec: number | null; avgRestSec: number | null }
  deviations: Deviations | null
  markers: {
    hard: string[]
    increaseNext: string[]
    notes: { exerciseId: string; name: string; note: string }[]
  }
  bodyweight: number | null
  /** Volume ÷ peso corporal. */
  relativeLoad: number | null
}

/** Junta os itens do mesmo exercício (raro, mas possível) num resumo. */
function summarize(items: ItemBundle[], bodyweight: number | null): ExerciseSummary[] {
  const byExercise = new Map<string, ItemBundle[]>()
  for (const it of items) {
    if (workSets(it).length === 0) continue
    byExercise.set(it.exercise.id, [...(byExercise.get(it.exercise.id) ?? []), it])
  }
  return [...byExercise.values()].map((group) => {
    const e = group[0].exercise
    const sets = group.flatMap(workSets)
    const oneRms = sets.map((s) => set1RM(s, e, bodyweight)).filter((v): v is number => v !== null)
    return {
      exerciseId: e.id,
      name: e.name,
      sets: sets.length,
      reps: sets.reduce((n, s) => n + repsOf(s, e), 0),
      volume: group.reduce((v, it) => v + itemVolume(it, bodyweight), 0),
      max1RM: oneRms.length ? Math.max(...oneRms) : null,
    }
  })
}

function deviationsFrom(
  b: SessionBundle,
  templateItems: Pick<TemplateExercise, 'exerciseId' | 'order'>[],
): Deviations {
  const planned = [...templateItems].sort((x, y) => x.order - y.order).map((t) => t.exerciseId)
  const inSession = new Set(b.items.map((it) => it.exercise.id))
  const main = b.items.filter((it) => it.item.block === 'main')
  const missing = planned.filter((id) => !inSession.has(id))
  const extra = main.filter((it) => !planned.includes(it.exercise.id)).map((it) => it.exercise.id)
  const pairs = Math.min(missing.length, extra.length)
  return {
    skipped: b.items.filter((it) => it.item.skipped && planned.includes(it.exercise.id)).map((it) => it.exercise.id),
    swapped: missing.slice(0, pairs).map((from, i) => ({ from, to: extra[i] })),
    added: extra.slice(pairs),
    removed: missing.slice(pairs),
  }
}

export function sessionStats(b: SessionBundle, ctx: SessionContext): SessionStats {
  const bw = ctx.bodyweightAt(b.session.startedAt)
  const items = b.items.filter((it) => !it.item.skipped)
  const work = items.flatMap((it) => workSets(it).map((s) => ({ s, e: it.exercise })))
  const volume = sessionVolume(b, bw)
  const totalReps = work.reduce((n, { s, e }) => n + repsOf(s, e), 0)

  const times = work.map(({ s }) => new Date(s.loggedAt).getTime()).sort((x, y) => x - y)
  const durationMs = sessionDuration(b)
  const minutes = durationMs !== null ? durationMs / 60_000 : 0

  const byMuscle = new Map<string, number>()
  for (const it of items) {
    const v = itemVolume(it, bw)
    if (v > 0) byMuscle.set(it.exercise.primaryMuscle, (byMuscle.get(it.exercise.primaryMuscle) ?? 0) + v)
  }

  // Comparação com a última sessão da mesma ficha.
  const current = summarize(items, bw)
  const prevBw = ctx.previous ? ctx.bodyweightAt(ctx.previous.session.startedAt) : null
  const prev = ctx.previous ? new Map(summarize(ctx.previous.items, prevBw).map((x) => [x.exerciseId, x])) : null
  const exercises: ExerciseComparison[] = current.map((x) => {
    const p = prev?.get(x.exerciseId)
    return {
      ...x,
      volumeChange: p ? change(x.volume, p.volume) : null,
      setsChange: p ? change(x.sets, p.sets) : null,
      repsChange: p ? change(x.reps, p.reps) : null,
      max1RMChange: p && x.max1RM !== null ? change(x.max1RM, p.max1RM) : null,
    }
  })
  const prevTotals = prev
    ? [...prev.values()].reduce((t, x) => ({ sets: t.sets + x.sets, reps: t.reps + x.reps }), { sets: 0, reps: 0 })
    : null
  const vsPrevious =
    ctx.previous && prevTotals
      ? {
          volume: change(volume, sessionVolume(ctx.previous, prevBw)),
          sets: change(work.length, prevTotals.sets),
          reps: change(totalReps, prevTotals.reps),
        }
      : null

  // Recordes batidos.
  const records = current
    .map((x) => {
      const group = items.filter((it) => it.exercise.id === x.exerciseId)
      const kinds = sessionRecordKinds(group.flatMap(workSets), group[0].exercise, bw, ctx.priorRecords(x.exerciseId))
      return { exerciseId: x.exerciseId, name: x.name, kinds }
    })
    .filter((r) => r.kinds.length > 0)

  // Fadiga: só exercícios de reps com todas as séries válidas na mesma carga.
  const fatigue = items
    .filter((it) => it.exercise.measureType !== 'time')
    .map((it) => ({ it, sets: workSets(it) }))
    .filter(({ sets }) => sets.length >= 2 && sets.every((s) => (s.loadKg ?? 0) === (sets[0].loadKg ?? 0)))
    .map(({ it, sets }) => {
      const first = repsOf(sets[0], it.exercise)
      const last = repsOf(sets[sets.length - 1], it.exercise)
      return first > 0 ? { exerciseId: it.exercise.id, name: it.exercise.name, drop: last / first - 1 } : null
    })
    .filter((f): f is NonNullable<typeof f> => f !== null)

  const intervals = times.slice(1).map((t, i) => (t - times[i]) / 1000)
  const rests = work.map(({ s }) => s.restSec).filter((r): r is number => r !== null)

  const withName = (it: ItemBundle) => it.exercise.id
  return {
    volume,
    workSets: work.length,
    warmupSets: items.reduce((n, it) => n + warmupSets(it).length, 0),
    totalReps,
    durationMs,
    density: minutes > 0 ? volume / minutes : null,
    volumeByMuscle: [...byMuscle].map(([muscle, v]) => ({ muscle, volume: v })).sort((x, y) => y.volume - x.volume),
    exercises,
    vsPrevious,
    intensity: b.session.templateId
      ? intensity(
          volume,
          ctx.recent.map((r) => sessionVolume(r, ctx.bodyweightAt(r.session.startedAt))),
        )
      : null,
    records,
    fatigue: { byExercise: fatigue, average: mean(fatigue.map((f) => f.drop)) },
    pace: { avgIntervalSec: mean(intervals), avgRestSec: mean(rests) },
    deviations: ctx.templateItems ? deviationsFrom(b, ctx.templateItems) : null,
    markers: {
      hard: b.items.filter((it) => it.item.effort === 'hard').map(withName),
      increaseNext: b.items.filter((it) => it.item.increaseNext).map(withName),
      notes: b.items
        .filter((it) => it.item.note)
        .map((it) => ({ exerciseId: it.exercise.id, name: it.exercise.name, note: it.item.note! })),
    },
    bodyweight: bw,
    relativeLoad: bw ? volume / bw : null,
  }
}

/** Duração: do início ao último `loggedAt` de série válida; null sem séries. */
export function sessionDuration(b: SessionBundle): number | null {
  const times = b.items.flatMap((it) => workSets(it).map((s) => new Date(s.loggedAt).getTime()))
  if (times.length === 0) return null
  return Math.max(0, Math.max(...times) - new Date(b.session.startedAt).getTime())
}

/** Números de cada sessão para listas (Histórico), calculados numa passada só. */
export interface SessionOverview {
  volume: number
  workSets: number
  durationMs: number | null
  intensity: { ratio: number; level: IntensityLevel } | null
  hard: boolean
}

export function sessionsOverview(bundles: SessionBundle[], bodyweightAt: BodyweightAt): Map<string, SessionOverview> {
  const result = new Map<string, SessionOverview>()
  const byTemplate = new Map<string, number[]>() // volumes anteriores, mais recente no fim
  const sorted = [...bundles].sort((a, b) => a.session.startedAt.localeCompare(b.session.startedAt))
  for (const b of sorted) {
    const volume = sessionVolume(b, bodyweightAt(b.session.startedAt))
    const workSetCount = b.items.reduce((n, it) => n + workSets(it).length, 0)
    const templateId = b.session.templateId
    const previous = templateId ? (byTemplate.get(templateId) ?? []) : []
    result.set(b.session.id, {
      volume,
      workSets: workSetCount,
      durationMs: sessionDuration(b),
      intensity: templateId && workSetCount > 0 ? intensity(volume, previous.slice(-INTENSITY_WINDOW)) : null,
      hard: b.items.some((it) => it.item.effort === 'hard'),
    })
    if (templateId && doneItems(b).length > 0) byTemplate.set(templateId, [...previous, volume])
  }
  return result
}
