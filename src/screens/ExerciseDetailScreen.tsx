import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { TrendChart } from '../components/charts.tsx'
import { Section, StatTile } from '../components/stats.tsx'
import { BackHeader, EmptyState } from '../components/ui.tsx'
import { CORE_CATEGORIES, MUSCLES } from '../db/catalog.ts'
import { useHistory } from '../db/history.ts'
import type { Exercise } from '../db/types.ts'
import { daysSince, formatDaysAgo, formatShortDate, formatWeekdayDate } from '../domain/dates.ts'
import { formatDecimal, formatNumber } from '../domain/numbers.ts'
import { EFFORTS, formatSet } from '../domain/sets.ts'
import { exerciseBests, exerciseHistory, type Best, type ExercisePoint } from '../metrics/exercise.ts'

/** Histórico completo, gráficos de força e volume e recordes de um exercício. */
export function ExerciseDetailScreen() {
  const { id } = useParams()
  const history = useHistory()
  if (history === undefined) return null
  const exercise = id ? history.exercises.get(id) : undefined
  if (!exercise) {
    return (
      <>
        <BackHeader to="/evolucao" title="Exercício" />
        <EmptyState>Exercício não encontrado.</EmptyState>
      </>
    )
  }
  const points = exerciseHistory(history.bundles, exercise.id, history.bodyweightAt)
  return <ExerciseDetail exercise={exercise} points={points} />
}

const kg = (v: number) => `${formatNumber(v)} kg`
const sec = (v: number) => `${formatNumber(v, 0)} s`
const when = (b: Best) => formatShortDate(b.date)

function ExerciseDetail({ exercise, points }: { exercise: Exercise; points: ExercisePoint[] }) {
  const bests = useMemo(() => exerciseBests(points, exercise.measureType, exercise.defaultReps), [points, exercise])
  const last = points[points.length - 1]
  const series = (pick: (p: ExercisePoint) => number | null) =>
    points.flatMap((p) => {
      const value = pick(p)
      return value !== null && value > 0 ? [{ date: p.date, value }] : []
    })
  const oneRm = series((p) => p.max1RM)
  const volume = series((p) => p.volume)
  const maxReps = series((p) => p.maxReps)
  const totalReps = series((p) => p.totalReps)
  const hold = series((p) => p.maxDuration)
  const label = exercise.coreCategory ? CORE_CATEGORIES[exercise.coreCategory] : (MUSCLES[exercise.primaryMuscle] ?? exercise.primaryMuscle)

  return (
    <>
      <BackHeader
        to="/evolucao"
        title={exercise.name}
        action={
          <Link to={`/biblioteca/exercicios/${exercise.id}`} className="px-2 py-2 text-sm font-medium text-emerald-400">
            Editar
          </Link>
        }
      />
      <p className="-mt-3 mb-4 text-sm text-zinc-400">
        {label} · {points.length} {points.length === 1 ? 'sessão' : 'sessões'}
        {last && ` · última ${formatDaysAgo(daysSince(last.date))}`}
      </p>

      {points.length === 0 ? (
        <EmptyState>Ainda não há séries deste exercício.</EmptyState>
      ) : (
        <>
          <Section title="Recordes">
            <div className="grid grid-cols-2 gap-2">
              {bests.maxLoad && <StatTile label={exercise.usesBodyweight ? 'Maior carga extra' : 'Maior carga'} value={kg(bests.maxLoad.value)} hint={when(bests.maxLoad)} />}
              {bests.max1RM && <StatTile label="Maior 1RM estimado" value={kg(bests.max1RM.value)} hint={when(bests.max1RM)} />}
              {bests.maxSessionVolume && <StatTile label="Maior volume numa sessão" value={`${formatNumber(bests.maxSessionVolume.value, 0)} kg`} hint={when(bests.maxSessionVolume)} />}
              {bests.maxReps && <StatTile label="Mais reps numa série" value={bests.maxReps.value} hint={when(bests.maxReps)} />}
              {bests.maxDuration && <StatTile label="Maior tempo" value={sec(bests.maxDuration.value)} hint={when(bests.maxDuration)} />}
            </div>
            {bests.repsByLoad.length > 1 && (
              <div className="mt-2 rounded-2xl bg-zinc-900 px-4 py-3 text-sm">
                <p className="mb-1 text-xs font-medium text-zinc-400">Mais reps por carga</p>
                {bests.repsByLoad.map((r) => (
                  <p key={r.loadKg} className="flex justify-between tabular-nums">
                    <span>
                      {exercise.usesBodyweight && '+'}
                      {formatDecimal(r.loadKg)} kg × {r.reps}
                    </span>
                    <span className="text-zinc-500">{formatShortDate(r.date)}</span>
                  </p>
                ))}
              </div>
            )}
          </Section>

          <Section title="Evolução">
            <div className="space-y-2">
              {oneRm.length > 0 && <TrendChart title="Força · maior 1RM estimado (kg)" data={oneRm} />}
              {volume.length > 0 && <TrendChart title="Volume por sessão (kg)" data={volume} format={(v) => formatNumber(v, 0)} />}
              {hold.length > 0 && <TrendChart title="Maior tempo (s)" data={hold} format={(v) => formatNumber(v, 0)} />}
              {exercise.measureType === 'reps' && maxReps.length > 0 && <TrendChart title="Mais reps numa série" data={maxReps} format={(v) => formatNumber(v, 0)} />}
              {exercise.measureType === 'reps' && totalReps.length > 0 && <TrendChart title="Total de reps por sessão" data={totalReps} format={(v) => formatNumber(v, 0)} />}
            </div>
          </Section>

          <Section title="Histórico">
            <ol className="space-y-2">
              {[...points].reverse().map((p) => (
                <li key={p.sessionId}>
                  <Link to={`/historico/${p.sessionId}`} className="block rounded-2xl bg-zinc-900 px-4 py-3 active:bg-zinc-800">
                    <p className="flex items-center gap-2 text-sm text-zinc-400">
                      <span>{formatWeekdayDate(p.date)}</span>
                      <span className="truncate text-zinc-500">· {p.sessionName}</span>
                      {p.effort && <span className="ml-auto shrink-0 rounded-md bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">{EFFORTS[p.effort]}</span>}
                      {p.increaseNext && <span className="shrink-0 text-xs">🆙</span>}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                      {p.sets.map((s) => (
                        <span key={s.id} className={s.isWarmup ? 'text-zinc-500' : 'font-semibold'}>
                          {s.isWarmup && 'aq '}
                          {formatSet(s, exercise)}
                        </span>
                      ))}
                    </p>
                    {p.note && <p className="mt-1 text-sm text-zinc-400 italic">“{p.note}”</p>}
                  </Link>
                </li>
              ))}
            </ol>
          </Section>
        </>
      )}
    </>
  )
}
