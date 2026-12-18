import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { TrendChart, WeeklyFrequencyChart } from '../components/charts.tsx'
import { ScreenHeader } from '../components/ScreenHeader.tsx'
import { BarRow, ChangeText, Section, StatTile } from '../components/stats.tsx'
import { EmptyState, Segmented, Select } from '../components/ui.tsx'
import { CORE_CATEGORIES, CORE_MUSCLE, MUSCLES } from '../db/catalog.ts'
import { useHistory } from '../db/history.ts'
import { addDays, daysSince, formatDaysAgo, formatShortDate, startOfWeek } from '../domain/dates.ts'
import { formatNumber } from '../domain/numbers.ts'
import { change, doneItems, sessionVolume } from '../metrics/base.ts'
import { weekStreaks, weeklyFrequency } from '../metrics/calendar.ts'
import { coreDistribution, CORE_DISTRIBUTION_DAYS } from '../metrics/core.ts'
import { BEST_LABELS, exerciseHistory, exerciseSummaries, groupRecords, recordsSince, type MainMetric } from '../metrics/exercise.ts'
import { weeklySetsByMuscle } from '../metrics/muscles.ts'

type Period = '4w' | '3m' | '1y' | 'all'
const PERIODS: Record<Period, string> = { '4w': '4 sem', '3m': '3 meses', '1y': '1 ano', all: 'Tudo' }
const PERIOD_WEEKS: Record<Exclude<Period, 'all'>, number> = { '4w': 4, '3m': 13, '1y': 52 }

const METRIC_LABELS: Record<MainMetric, string> = { oneRm: '1RM est.', reps: 'mais reps', time: 'maior tempo' }
const formatMetric = (m: MainMetric, v: number) =>
  m === 'oneRm' ? `${formatNumber(v)} kg` : m === 'time' ? `${formatNumber(v, 0)} s` : formatNumber(v, 0)

export function EvolucaoScreen() {
  const history = useHistory()
  const [period, setPeriod] = useState<Period>('3m')
  const [muscle, setMuscle] = useState<string | null>(null)
  const [today] = useState(() => new Date())

  const data = useMemo(() => {
    if (!history) return null
    const bundles = history.bundles.filter((b) => doneItems(b).length > 0)
    const first = bundles[0]?.session.startedAt
    const weeks =
      period === 'all'
        ? first
          ? Math.max(4, Math.ceil((startOfWeek(today).getTime() - startOfWeek(new Date(first)).getTime()) / (7 * 86_400_000)) + 1)
          : 4
        : PERIOD_WEEKS[period]
    const since = addDays(startOfWeek(today), -7 * (weeks - 1)).toISOString()
    const inPeriod = bundles.filter((b) => b.session.startedAt >= since)
    const dates = bundles.map((b) => b.session.startedAt)
    const skills = [...history.exercises.values()].filter((e) => e.isSkill)
    const coreExercises = [...history.exercises.values()].filter((e) => e.primaryMuscle === CORE_MUSCLE && !e.archived)
    const lastDone = new Map<string, string>()
    for (const b of bundles) for (const it of doneItems(b)) lastDone.set(it.exercise.id, b.session.startedAt)
    return {
      weeks,
      inPeriod,
      volume: inPeriod.reduce((v, b) => v + sessionVolume(b, history.bodyweightAt(b.session.startedAt)), 0),
      streaks: weekStreaks(dates, today),
      frequency: weeklyFrequency(dates, today, weeks),
      muscles: weeklySetsByMuscle(bundles, today, weeks),
      exercises: exerciseSummaries(bundles, history.bodyweightAt, since),
      records: recordsSince(bundles, history.bodyweightAt, since),
      core: coreDistribution(bundles, today),
      coreLast: coreExercises
        .map((e) => ({ exercise: e, last: lastDone.get(e.id) ?? null }))
        .sort((a, b) => (a.last ?? '').localeCompare(b.last ?? '') || a.exercise.name.localeCompare(b.exercise.name, 'pt-BR')),
      skills: skills
        .map((e) => {
          const points = exerciseHistory(bundles, e.id, history.bodyweightAt)
          const metric = e.measureType === 'time' ? 'maxDuration' : 'totalReps'
          return {
            exercise: e,
            metric,
            data: points.flatMap((p) => (p[metric] ? [{ date: p.date, value: p[metric]! }] : [])),
          }
        })
        .filter((s) => s.data.length > 0),
    }
  }, [history, period, today])

  if (!history || !data) return null

  const sessionCount = data.inPeriod.length
  const muscleOptions = Object.fromEntries(
    data.muscles.map((m) => [m.muscle, MUSCLES[m.muscle] ?? m.muscle]).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')),
  )
  const byMuscle = <T extends { exercise: { primaryMuscle: string } }>(rows: T[]) =>
    muscle ? rows.filter((r) => r.exercise.primaryMuscle === muscle) : rows
  const maxMuscle = Math.max(...data.muscles.map((m) => Math.max(m.average, m.thisWeek)), 0)
  const maxCore = Math.max(...data.core.map((c) => c.sets), 0)

  return (
    <>
      <ScreenHeader title="Evolução" subtitle="Força, volume e frequência ao longo do tempo" />

      {history.bundles.every((b) => doneItems(b).length === 0) ? (
        <EmptyState>Registre alguns treinos para ver a evolução aqui.</EmptyState>
      ) : (
        <>
          <div className="mb-3">
            <Segmented value={period} onChange={setPeriod} options={PERIODS} />
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2">
            <StatTile label="Treinos no período" value={sessionCount} hint={`${formatNumber(sessionCount / data.weeks)} por semana`} />
            <StatTile label="Volume no período" value={`${formatNumber(data.volume / 1000)} t`} hint={`${formatNumber(data.volume, 0)} kg`} />
            <StatTile label="Sequência" value={`${data.streaks.current} sem.`} hint={`recorde ${data.streaks.record} sem.`} />
            <StatTile label="Esta semana" value={`${data.streaks.daysThisWeek} ${data.streaks.daysThisWeek === 1 ? 'dia' : 'dias'}`} />
          </div>

          <Section title="Frequência">
            <WeeklyFrequencyChart data={data.frequency} />
          </Section>

          <Section title="Séries por grupo" aside="esta semana · média semanal">
            <div className="space-y-3 rounded-2xl bg-zinc-900 px-4 py-3">
              {data.muscles.map((m) => (
                <BarRow
                  key={m.muscle}
                  label={MUSCLES[m.muscle] ?? m.muscle}
                  value={m.average}
                  max={maxMuscle}
                  text={`${formatNumber(m.thisWeek)} · ${formatNumber(m.average)}`}
                />
              ))}
            </div>
            <p className="mt-1 px-1 text-xs text-zinc-500">Séries válidas; músculos secundários contam meia série.</p>
          </Section>

          <div className="mb-3">
            <Select ariaLabel="Filtrar por grupo muscular" value={muscle} onChange={setMuscle} options={muscleOptions} placeholder="Todos os grupos" />
          </div>

          {byMuscle(data.records).length > 0 && (
            <Section title="🏆 Recordes no período">
              <ul className="divide-y divide-zinc-800/80 rounded-2xl bg-zinc-900 text-sm">
                {groupRecords(byMuscle(data.records))
                  .slice(0, 10)
                  .map((g) => (
                    <li key={g.exercise.id}>
                      <Link to={`/evolucao/exercicio/${g.exercise.id}`} className="block px-4 py-2.5 active:bg-zinc-800">
                        <span className="flex items-baseline gap-2">
                          <span className="min-w-0 truncate font-medium">{g.exercise.name}</span>
                          <span className="ml-auto shrink-0 text-xs text-zinc-500">{formatShortDate(g.date)}</span>
                        </span>
                        <span className="block text-amber-300/90">{g.kinds.map((k) => BEST_LABELS[k]).join(', ')}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </Section>
          )}

          <Section title="Exercícios" aside="primeira → última vez no período">
            {byMuscle(data.exercises).length === 0 ? (
              <EmptyState>Nenhum exercício no período.</EmptyState>
            ) : (
              <ol className="space-y-2">
                {byMuscle(data.exercises).map((row) => (
                  <li key={row.exercise.id}>
                    <Link
                      to={`/evolucao/exercicio/${row.exercise.id}`}
                      className="flex min-h-14 items-center gap-3 rounded-2xl bg-zinc-900 px-4 py-2.5 active:bg-zinc-800"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{row.exercise.name}</span>
                        <span className="block text-sm text-zinc-500">
                          {row.sessions} {row.sessions === 1 ? 'sessão' : 'sessões'} · {formatDaysAgo(daysSince(row.lastDate))}
                        </span>
                      </span>
                      {row.last !== null && (
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums">{formatMetric(row.metric, row.last)}</span>
                          <span className="block text-xs text-zinc-500">
                            {METRIC_LABELS[row.metric]} {row.sessions > 1 && <ChangeText change={change(row.last, row.first)} />}
                          </span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section title="Core por categoria" aside={`últimos ${CORE_DISTRIBUTION_DAYS} dias`}>
            <div className="space-y-3 rounded-2xl bg-zinc-900 px-4 py-3">
              {data.core.map((c) => (
                <BarRow key={c.category} label={CORE_CATEGORIES[c.category]} value={c.sets} max={maxCore} text={`${c.sets} séries`} />
              ))}
            </div>
          </Section>

          {data.skills.length > 0 && (
            <Section title="Habilidades">
              <div className="space-y-2">
                {data.skills.map((s) => (
                  <TrendChart
                    key={s.exercise.id}
                    title={`${s.exercise.name} · ${s.metric === 'maxDuration' ? 'maior tempo (s)' : 'reps por sessão'}`}
                    data={s.data}
                    format={(v) => formatNumber(v, 0)}
                  />
                ))}
              </div>
            </Section>
          )}

          <Section title="Dias desde cada core">
            <ul className="divide-y divide-zinc-800/80 rounded-2xl bg-zinc-900 text-sm">
              {data.coreLast.map(({ exercise, last }) => (
                <li key={exercise.id}>
                  <Link to={`/evolucao/exercicio/${exercise.id}`} className="flex min-h-11 items-center justify-between gap-2 px-4 active:bg-zinc-800">
                    <span className="truncate">{exercise.name}</span>
                    <span className="shrink-0 text-zinc-400">{last ? formatDaysAgo(daysSince(last)) : 'nunca feito'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}
