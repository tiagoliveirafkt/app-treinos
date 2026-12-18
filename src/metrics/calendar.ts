import { CORE_MUSCLE } from '../db/catalog.ts'
import { addDays, dayKey, monthKey, startOfWeek } from '../domain/dates.ts'
import { mean, workSets } from './base.ts'
import type { SessionBundle } from './types.ts'

/**
 * Grupo muscular que dá a cor do dia no calendário: o grupo principal com mais séries
 * válidas na sessão, sem contar o core (que existe em todo treino). Só core: core.
 */
export function sessionMuscle(b: SessionBundle): string | null {
  const count = new Map<string, number>()
  for (const it of b.items) {
    const n = workSets(it).length
    if (n > 0) count.set(it.exercise.primaryMuscle, (count.get(it.exercise.primaryMuscle) ?? 0) + n)
  }
  const ranked = [...count].sort((a, b) => b[1] - a[1])
  return (ranked.find(([m]) => m !== CORE_MUSCLE) ?? ranked[0])?.[0] ?? null
}

export interface TrainingDay {
  sessionIds: string[]
  /** Grupo da primeira sessão do dia que tem séries. */
  muscle: string | null
}

/** Dias com sessão (chave "AAAA-MM-DD"), na ordem em que aconteceram. */
export function trainingDays(bundles: SessionBundle[]): Map<string, TrainingDay> {
  const days = new Map<string, TrainingDay>()
  const sorted = [...bundles].sort((a, b) => a.session.startedAt.localeCompare(b.session.startedAt))
  for (const b of sorted) {
    const key = dayKey(b.session.startedAt)
    const day = days.get(key) ?? { sessionIds: [], muscle: null }
    day.sessionIds.push(b.session.id)
    day.muscle ??= sessionMuscle(b)
    days.set(key, day)
  }
  return days
}

export interface CalendarCell {
  key: string
  date: Date
  day: TrainingDay | null
  future: boolean
}

/** Grade do calendário: `weeks` colunas (semanas de segunda a domingo), a última é a atual. */
export function calendarWeeks(days: Map<string, TrainingDay>, today: Date, weeks: number): CalendarCell[][] {
  const todayKey = dayKey(today)
  const first = addDays(startOfWeek(today), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(first, w * 7 + d)
      const key = dayKey(date)
      return { key, date, day: days.get(key) ?? null, future: key > todayKey }
    }),
  )
}

/**
 * Sequência em semanas com pelo menos um treino. Nunca zera o histórico: mostra a
 * atual e a recorde. A semana corrente sem treino ainda não quebra a sequência.
 */
export function weekStreaks(dates: string[], today: Date): { daysThisWeek: number; current: number; record: number } {
  const thisWeek = dayKey(startOfWeek(today))
  const weeks = new Set(dates.map((d) => dayKey(startOfWeek(new Date(d)))))
  const daysThisWeek = new Set(dates.filter((d) => dayKey(startOfWeek(new Date(d))) === thisWeek).map((d) => dayKey(d))).size

  let current = 0
  let cursor = startOfWeek(today)
  if (!weeks.has(thisWeek)) cursor = addDays(cursor, -7)
  while (weeks.has(dayKey(cursor))) {
    current++
    cursor = addDays(cursor, -7)
  }

  let record = 0
  let run = 0
  let prev: Date | null = null
  for (const key of [...weeks].sort()) {
    const [y, m, d] = key.split('-').map(Number)
    const week = new Date(y, m - 1, d)
    run = prev && dayKey(addDays(prev, 7)) === key ? run + 1 : 1
    record = Math.max(record, run)
    prev = week
  }
  return { daysThisWeek, current, record: Math.max(record, current) }
}

/** Média móvel: semana e as 3 anteriores. */
export const MOVING_AVERAGE_WEEKS = 4

/** Sessões por semana nas últimas `weeks` semanas (mais antiga primeiro), com média móvel de 4. */
export function weeklyFrequency(dates: string[], today: Date, weeks: number): { weekStart: string; count: number; average: number }[] {
  const counts = new Map<string, number>()
  for (const d of dates) {
    const key = dayKey(startOfWeek(new Date(d)))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const total = weeks + MOVING_AVERAGE_WEEKS - 1
  const start = addDays(startOfWeek(today), -7 * (total - 1))
  const series = Array.from({ length: total }, (_, i) => {
    const key = dayKey(addDays(start, 7 * i))
    return { weekStart: key, count: counts.get(key) ?? 0 }
  })
  return series.slice(MOVING_AVERAGE_WEEKS - 1).map((w, i) => ({
    ...w,
    average: mean(series.slice(i, i + MOVING_AVERAGE_WEEKS).map((x) => x.count)) ?? 0,
  }))
}

/** Sessões por mês nos últimos `months` meses (mais antigo primeiro). */
export function monthlyFrequency(dates: string[], today: Date, months: number): { month: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const d of dates) counts.set(monthKey(d), (counts.get(monthKey(d)) ?? 0) + 1)
  return Array.from({ length: months }, (_, i) => {
    const key = monthKey(new Date(today.getFullYear(), today.getMonth() - (months - 1 - i), 1))
    return { month: key, count: counts.get(key) ?? 0 }
  })
}
