import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ScreenHeader } from '../components/ScreenHeader.tsx'
import { IntensityBadge, StatTile } from '../components/stats.tsx'
import { TrainingCalendar } from '../components/TrainingCalendar.tsx'
import { EmptyState, Select } from '../components/ui.tsx'
import { MUSCLES } from '../db/catalog.ts'
import { useHistory } from '../db/history.ts'
import { dayKey, formatElapsed, formatShortDate, formatTime, formatWeekdayDate, monthKey } from '../domain/dates.ts'
import { formatNumber } from '../domain/numbers.ts'
import { doneItems } from '../metrics/base.ts'
import { calendarWeeks, trainingDays, weekStreaks } from '../metrics/calendar.ts'
import { sessionsOverview } from '../metrics/session.ts'

/** Semanas no calendário: cabe na largura de um celular. */
const CALENDAR_WEEKS = 17
const FREE = 'livre'

export function HistoricoScreen() {
  const history = useHistory()
  const navigate = useNavigate()
  const [template, setTemplate] = useState<string | null>(null)
  const [muscle, setMuscle] = useState<string | null>(null)
  const [day, setDay] = useState<string | null>(null)
  const [today] = useState(() => new Date())

  const data = useMemo(() => {
    if (!history) return null
    const bundles = history.bundles.filter((b) => doneItems(b).length > 0 || b.session.finishedAt === null)
    const days = trainingDays(bundles.filter((b) => doneItems(b).length > 0))
    const dates = [...days.keys()].map((k) => `${k}T12:00:00`)
    return {
      bundles,
      weeks: calendarWeeks(days, today, CALENDAR_WEEKS),
      streaks: weekStreaks(dates, today),
      thisMonth: [...days.keys()].filter((k) => k.startsWith(monthKey(today))).length,
      overview: sessionsOverview(bundles, history.bodyweightAt),
    }
  }, [history, today])

  if (!history || !data) return null

  const templateOptions: Record<string, string> = { [FREE]: 'Treino livre' }
  for (const t of history.templates) templateOptions[t.id] = t.name
  const muscleOptions = Object.fromEntries(
    [...new Set(data.bundles.flatMap((b) => doneItems(b).map((it) => it.exercise.primaryMuscle)))]
      .sort((a, b) => (MUSCLES[a] ?? a).localeCompare(MUSCLES[b] ?? b, 'pt-BR'))
      .map((m) => [m, MUSCLES[m] ?? m]),
  )

  const list = [...data.bundles]
    .reverse()
    .filter((b) => !template || (template === FREE ? b.session.templateId === null : b.session.templateId === template))
    .filter((b) => !muscle || doneItems(b).some((it) => it.exercise.primaryMuscle === muscle))
    .filter((b) => !day || dayKey(b.session.startedAt) === day)

  return (
    <>
      <ScreenHeader title="Histórico" subtitle="Todos os treinos feitos" />

      <div className="mb-3 grid grid-cols-3 gap-2">
        <StatTile label="Esta semana" value={`${data.streaks.daysThisWeek} ${data.streaks.daysThisWeek === 1 ? 'dia' : 'dias'}`} />
        <StatTile label="Sequência" value={`${data.streaks.current} sem.`} hint={`recorde ${data.streaks.record}`} />
        <StatTile label="Este mês" value={`${data.thisMonth} ${data.thisMonth === 1 ? 'dia' : 'dias'}`} />
      </div>

      <div className="mb-5">
        <TrainingCalendar
          weeks={data.weeks}
          selected={day}
          onSelect={(cell) => {
            const ids = cell.day?.sessionIds ?? []
            if (ids.length === 1) navigate(`/historico/${ids[0]}`)
            else setDay(day === cell.key ? null : cell.key)
          }}
        />
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <Select ariaLabel="Filtrar por ficha" value={template} onChange={setTemplate} options={templateOptions} placeholder="Todas as fichas" />
        <Select ariaLabel="Filtrar por grupo muscular" value={muscle} onChange={setMuscle} options={muscleOptions} placeholder="Todos os grupos" />
      </div>
      {day && (
        <button type="button" onClick={() => setDay(null)} className="mb-3 min-h-10 rounded-full border border-emerald-500 bg-emerald-500/15 px-3.5 text-sm text-emerald-300">
          {formatShortDate(`${day}T12:00:00`)} ×
        </button>
      )}

      {data.bundles.length === 0 ? (
        <EmptyState>Nenhum treino registrado ainda. Os treinos finalizados aparecem aqui.</EmptyState>
      ) : list.length === 0 ? (
        <EmptyState>Nenhum treino com esses filtros.</EmptyState>
      ) : (
        <ol className="space-y-2">
          {list.map((b) => {
            const o = data.overview.get(b.session.id)!
            const open = b.session.finishedAt === null
            return (
              <li key={b.session.id}>
                <Link
                  to={open ? `/treino/${b.session.id}` : `/historico/${b.session.id}`}
                  className="block rounded-2xl bg-zinc-900 px-4 py-3 active:bg-zinc-800"
                >
                  <p className="flex items-center gap-2">
                    <span className="min-w-0 truncate font-medium">{b.session.name}</span>
                    {o.hard && <span aria-label="marcado difícil">💀</span>}
                    <span className="ml-auto flex shrink-0 items-center gap-1.5">
                      {open && <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">em andamento</span>}
                      {o.intensity && <IntensityBadge level={o.intensity.level} />}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-400">
                    {formatWeekdayDate(b.session.startedAt)} · {formatTime(b.session.startedAt)}
                    {o.durationMs !== null && ` · ${formatElapsed(o.durationMs)}`}
                    {o.volume > 0 && ` · ${formatNumber(o.volume, 0)} kg`}
                  </p>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
