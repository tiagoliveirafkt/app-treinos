import type { Effort, Exercise, SetEntry } from '../db/types.ts'
import { repsOf, set1RM, sumVolume, workSets } from './base.ts'
import type { BodyweightAt, SessionBundle } from './types.ts'

/** Um exercício numa sessão, pronto para os gráficos e o histórico do detalhe do exercício. */
export interface ExercisePoint {
  sessionId: string
  sessionName: string
  date: string
  sets: SetEntry[] // todas, inclusive aquecimento, para mostrar
  workSets: number
  totalReps: number
  maxReps: number | null
  maxLoad: number | null
  volume: number
  max1RM: number | null
  maxDuration: number | null
  totalDuration: number
  effort: Effort | null
  increaseNext: boolean
  note: string | null
}

/** Histórico de um exercício, da sessão mais antiga para a mais nova (só sessões com séries válidas). */
export function exerciseHistory(bundles: SessionBundle[], exerciseId: string, bodyweightAt: BodyweightAt): ExercisePoint[] {
  return [...bundles]
    .sort((a, b) => a.session.startedAt.localeCompare(b.session.startedAt))
    .flatMap((b): ExercisePoint[] => {
      const items = b.items.filter((it) => it.exercise.id === exerciseId)
      const work = items.flatMap(workSets)
      if (work.length === 0) return []
      const e = items[0].exercise
      const bw = bodyweightAt(b.session.startedAt)
      const reps = e.measureType === 'time' ? [] : work.map((s) => repsOf(s, e))
      const loads = work.map((s) => s.loadKg).filter((l): l is number => l !== null && l > 0)
      const oneRms = work.map((s) => set1RM(s, e, bw)).filter((v): v is number => v !== null)
      const durations = work.map((s) => s.durationSec ?? 0)
      const main = items.find((it) => !it.item.skipped) ?? items[0]
      return [
        {
          sessionId: b.session.id,
          sessionName: b.session.name,
          date: b.session.startedAt,
          sets: items.flatMap((it) => it.sets),
          workSets: work.length,
          totalReps: reps.reduce((a, r) => a + r, 0),
          maxReps: reps.length ? Math.max(...reps) : null,
          maxLoad: loads.length ? Math.max(...loads) : null,
          volume: sumVolume(work, e, bw),
          max1RM: oneRms.length ? Math.max(...oneRms) : null,
          maxDuration: e.measureType === 'time' ? Math.max(...durations) : null,
          totalDuration: e.measureType === 'time' ? durations.reduce((a, d) => a + d, 0) : 0,
          effort: main.item.effort,
          increaseNext: main.item.increaseNext,
          note: main.item.note,
        },
      ]
    })
}

/** Melhor marca e quando foi feita. */
export interface Best {
  value: number
  date: string
  sessionId: string
}

export interface ExerciseBests {
  maxLoad: Best | null
  max1RM: Best | null
  maxSessionVolume: Best | null
  maxReps: Best | null
  maxDuration: Best | null
  /** Mais reps com cada carga (as 5 cargas mais altas), para a tabela de recordes. */
  repsByLoad: { loadKg: number; reps: number; date: string }[]
}

function best(points: ExercisePoint[], pick: (p: ExercisePoint) => number | null): Best | null {
  let found: Best | null = null
  for (const p of points) {
    const v = pick(p)
    if (v !== null && v > 0 && (!found || v > found.value)) found = { value: v, date: p.date, sessionId: p.sessionId }
  }
  return found
}

/** Recordes pessoais do exercício, com a data de cada um (a primeira vez que a marca foi atingida). */
export function exerciseBests(points: ExercisePoint[], measureType: 'reps' | 'time' | 'load_reps', defaultReps: number): ExerciseBests {
  const byLoad = new Map<number, { reps: number; date: string }>()
  if (measureType !== 'time') {
    for (const p of points) {
      for (const s of p.sets) {
        if (s.isWarmup || s.loadKg === null || s.loadKg <= 0) continue
        const reps = s.reps ?? (measureType === 'load_reps' ? defaultReps : 0)
        const cur = byLoad.get(s.loadKg)
        if (!cur || reps > cur.reps) byLoad.set(s.loadKg, { reps, date: p.date })
      }
    }
  }
  return {
    maxLoad: best(points, (p) => p.maxLoad),
    max1RM: best(points, (p) => p.max1RM),
    maxSessionVolume: best(points, (p) => p.volume),
    maxReps: best(points, (p) => p.maxReps),
    maxDuration: best(points, (p) => p.maxDuration),
    repsByLoad: [...byLoad]
      .map(([loadKg, v]) => ({ loadKg, ...v }))
      .sort((a, b) => b.loadKg - a.loadKg)
      .slice(0, 5),
  }
}

/** Indicador principal de um exercício: força (1RM) em carga e reps, reps em peso corporal, tempo em isometria. */
export type MainMetric = 'oneRm' | 'reps' | 'time'

export function mainMetric(e: Pick<Exercise, 'measureType'>): MainMetric {
  return e.measureType === 'time' ? 'time' : e.measureType === 'reps' ? 'reps' : 'oneRm'
}

const metricValue = (p: ExercisePoint, m: MainMetric) => (m === 'oneRm' ? p.max1RM : m === 'reps' ? p.maxReps : p.maxDuration)

export interface ExerciseSummaryRow {
  exercise: Exercise
  sessions: number
  lastDate: string
  metric: MainMetric
  /** Primeiro e último valor do indicador principal no período (null se não há). */
  first: number | null
  last: number | null
}

/** Exercícios feitos desde `since` (ISO), do feito mais recentemente ao mais antigo. */
export function exerciseSummaries(bundles: SessionBundle[], bodyweightAt: BodyweightAt, since: string): ExerciseSummaryRow[] {
  const recent = bundles.filter((b) => b.session.startedAt >= since)
  const exercises = new Map<string, Exercise>()
  for (const b of recent) for (const it of b.items) if (workSets(it).length > 0) exercises.set(it.exercise.id, it.exercise)
  return [...exercises.values()]
    .map((exercise) => {
      const points = exerciseHistory(recent, exercise.id, bodyweightAt)
      const metric = mainMetric(exercise)
      const values = points.map((p) => metricValue(p, metric)).filter((v): v is number => v !== null && v > 0)
      return {
        exercise,
        sessions: points.length,
        lastDate: points[points.length - 1].date,
        metric,
        first: values[0] ?? null,
        last: values[values.length - 1] ?? null,
      }
    })
    .sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.exercise.name.localeCompare(b.exercise.name, 'pt-BR'))
}

export type BestKind = 'maxLoad' | 'max1RM' | 'maxSessionVolume' | 'maxReps' | 'maxDuration'

export const BEST_LABELS: Record<BestKind, string> = {
  maxLoad: 'maior carga',
  max1RM: 'maior 1RM estimado',
  maxSessionVolume: 'maior volume numa sessão',
  maxReps: 'mais reps numa série',
  maxDuration: 'maior tempo',
}

/**
 * Recordes pessoais (de todo o histórico) alcançados desde `since`, mais recente primeiro.
 * Só conta quando o exercício já tinha sido feito antes (a primeira vez não é recorde).
 */
export function recordsSince(
  bundles: SessionBundle[],
  bodyweightAt: BodyweightAt,
  since: string,
): { exercise: Exercise; kind: BestKind; best: Best }[] {
  const exercises = new Map<string, Exercise>()
  for (const b of bundles) if (b.session.startedAt >= since) for (const it of b.items) exercises.set(it.exercise.id, it.exercise)
  const kinds: BestKind[] = ['maxLoad', 'max1RM', 'maxSessionVolume', 'maxReps', 'maxDuration']
  return [...exercises.values()]
    .flatMap((exercise) => {
      const points = exerciseHistory(bundles, exercise.id, bodyweightAt)
      if (points.length < 2) return []
      const bests = exerciseBests(points, exercise.measureType, exercise.defaultReps)
      return kinds.flatMap((kind) => {
        const best = bests[kind] as Best | null
        return best && best.date >= since && best.sessionId !== points[0].sessionId ? [{ exercise, kind, best }] : []
      })
    })
    .sort((a, b) => b.best.date.localeCompare(a.best.date))
}

/** Junta os recordes do mesmo exercício (vêm do mais recente para o mais antigo). */
export function groupRecords(records: { exercise: Exercise; kind: BestKind; best: Best }[]) {
  const groups = new Map<string, { exercise: Exercise; kinds: BestKind[]; date: string }>()
  for (const r of records) {
    const g = groups.get(r.exercise.id)
    if (g) g.kinds.push(r.kind)
    else groups.set(r.exercise.id, { exercise: r.exercise, kinds: [r.kind], date: r.best.date })
  }
  return [...groups.values()]
}
