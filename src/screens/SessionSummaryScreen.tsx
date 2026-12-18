import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAutosave } from '../app/useAutosave.ts'
import { BarRow, ChangeText, IntensityBadge, Section, StatTile } from '../components/stats.tsx'
import { BackHeader, EmptyState, Field, TextArea } from '../components/ui.tsx'
import { BLOCKS, MUSCLES } from '../db/catalog.ts'
import { useHistory, type History } from '../db/history.ts'
import { updateSessionNote } from '../db/sessions.ts'
import { formatElapsed, formatTime, formatWeekdayDate } from '../domain/dates.ts'
import { formatChange, formatNumber } from '../domain/numbers.ts'
import { EFFORTS, formatSet } from '../domain/sets.ts'
import { formatClock } from '../domain/timers.ts'
import { RECORD_LABELS } from '../metrics/records.ts'
import { sessionContext, sessionStats, type SessionStats } from '../metrics/session.ts'
import type { SessionBundle } from '../metrics/types.ts'

/** Resumo ao finalizar o treino e detalhe de uma sessão do Histórico. */
export function SessionSummaryScreen() {
  const { sessionId } = useParams()
  const history = useHistory()
  if (history === undefined) return null
  const bundle = history.bundles.find((b) => b.session.id === sessionId)
  if (!bundle) {
    return (
      <>
        <BackHeader to="/historico" title="Treino" />
        <EmptyState>Treino não encontrado.</EmptyState>
      </>
    )
  }
  return <SessionSummary key={bundle.session.id} bundle={bundle} history={history} />
}

function SessionSummary({ bundle, history }: { bundle: SessionBundle; history: History }) {
  const { session } = bundle
  const stats = useMemo(() => {
    const templateItems = session.templateId ? (history.templateItems.get(session.templateId) ?? []) : null
    return sessionStats(bundle, sessionContext(bundle, history.bundles, history.bodyweightAt, templateItems))
  }, [bundle, history, session.templateId])
  const previous = useMemo(
    () => sessionContext(bundle, history.bundles, history.bodyweightAt, null).previous,
    [bundle, history],
  )
  const name = (id: string) => history.exercises.get(id)?.name ?? 'Exercício'
  const finished = session.finishedAt !== null

  return (
    <>
      <BackHeader to="/historico" title={session.name} />
      <p className="-mt-3 mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
        <span>
          {formatWeekdayDate(session.startedAt)} · {formatTime(session.startedAt)}
          {stats.durationMs !== null && ` · ${formatElapsed(stats.durationMs)}`}
        </span>
        {stats.intensity && <IntensityBadge level={stats.intensity.level} />}
        {!finished && <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">em andamento</span>}
      </p>

      {stats.workSets === 0 ? (
        <EmptyState>Nenhuma série registrada neste treino.</EmptyState>
      ) : (
        <SummaryStats stats={stats} previousDate={previous?.session.startedAt ?? null} name={name} />
      )}

      <Section title="Exercícios e séries">
        <ol className="space-y-2">
          {bundle.items.map((it) => (
            <li key={it.item.id} className="rounded-2xl bg-zinc-900 px-4 py-3">
              <p className="flex items-center gap-2">
                <Link to={`/evolucao/exercicio/${it.exercise.id}`} className={`min-w-0 truncate font-medium ${it.item.skipped ? 'text-zinc-500 line-through' : ''}`}>
                  {it.exercise.name}
                </Link>
                {it.item.block !== 'main' && <span className="shrink-0 text-xs text-zinc-500">{BLOCKS[it.item.block].toLowerCase()}</span>}
                {it.item.effort && <span className="ml-auto shrink-0 rounded-md bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">{EFFORTS[it.item.effort]}</span>}
              </p>
              {it.item.skipped ? (
                <p className="text-sm text-zinc-500">pulado</p>
              ) : it.sets.length === 0 ? (
                <p className="text-sm text-zinc-500">sem séries</p>
              ) : (
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                  {it.sets.map((s) => (
                    <span key={s.id} className={s.isWarmup ? 'text-zinc-500' : 'font-semibold'}>
                      {s.isWarmup && 'aq '}
                      {formatSet(s, it.exercise)}
                    </span>
                  ))}
                </p>
              )}
              {it.item.note && <p className="mt-1 text-sm text-zinc-400 italic">“{it.item.note}”</p>}
            </li>
          ))}
        </ol>
      </Section>

      <SessionNote sessionId={session.id} initial={session.note ?? ''} />

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Link to={`/treino/${session.id}`} className="flex min-h-12 items-center justify-center rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700">
          {finished ? 'Corrigir séries' : 'Voltar ao treino'}
        </Link>
        <Link to="/" className="flex min-h-12 items-center justify-center rounded-xl bg-emerald-600 px-4 font-semibold text-white active:bg-emerald-700">
          Concluir
        </Link>
      </div>
    </>
  )
}

function SummaryStats({ stats, previousDate, name }: { stats: SessionStats; previousDate: string | null; name: (id: string) => string }) {
  const maxMuscle = Math.max(...stats.volumeByMuscle.map((m) => m.volume), 0)
  const deviations = stats.deviations
  const hasDeviations = deviations && (deviations.skipped.length || deviations.swapped.length || deviations.added.length || deviations.removed.length)
  const compared = stats.exercises.filter((x) => x.volumeChange !== null || x.max1RMChange !== null)

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-2">
        <StatTile
          label="Volume"
          value={`${formatNumber(stats.volume, 0)} kg`}
          hint={stats.vsPrevious ? <ChangeText change={stats.vsPrevious.volume} /> : undefined}
        />
        <StatTile
          label="Séries válidas"
          value={stats.workSets}
          hint={stats.warmupSets > 0 ? `+ ${stats.warmupSets} de aquecimento` : undefined}
        />
        <StatTile label="Repetições" value={formatNumber(stats.totalReps, 0)} hint={stats.vsPrevious ? <ChangeText change={stats.vsPrevious.reps} /> : undefined} />
        <StatTile
          label="Densidade"
          value={stats.density !== null ? `${formatNumber(stats.density, 0)} kg/min` : '—'}
          hint={stats.durationMs !== null ? formatElapsed(stats.durationMs) : undefined}
        />
        <StatTile
          label="Ritmo"
          value={stats.pace.avgIntervalSec !== null ? formatClock(stats.pace.avgIntervalSec) : '—'}
          hint="intervalo médio entre séries"
        />
        <StatTile
          label="Descanso médio"
          value={stats.pace.avgRestSec !== null ? formatClock(stats.pace.avgRestSec) : '—'}
          hint={stats.pace.avgRestSec !== null ? 'cronometrado' : 'sem descanso cronometrado'}
        />
        {stats.relativeLoad !== null && (
          <StatTile label="Carga relativa" value={`${formatNumber(stats.relativeLoad)}×`} hint={`volume ÷ ${formatNumber(stats.bodyweight!)} kg de peso`} />
        )}
        {stats.intensity && (
          <StatTile
            label="Intensidade"
            value={<IntensityBadge level={stats.intensity.level} />}
            hint={`${formatNumber(stats.intensity.ratio, 2)}× a média das últimas`}
          />
        )}
      </div>

      {stats.records.length > 0 && (
        <Section title="🏆 Recordes batidos">
          <ul className="space-y-1 rounded-2xl bg-amber-500/10 px-4 py-3">
            {stats.records.map((r) => (
              <li key={r.exerciseId}>
                <span className="font-medium">{r.name}</span>
                <span className="text-sm text-amber-300"> · {r.kinds.map((k) => RECORD_LABELS[k]).join(', ')}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {previousDate && compared.length > 0 && (
        <Section title="Comparação com a última vez" aside={formatWeekdayDate(previousDate)}>
          <div className="overflow-hidden rounded-2xl bg-zinc-900">
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 border-b border-zinc-800 px-4 py-2 text-xs text-zinc-500">
              <span>Exercício</span>
              <span className="w-12 text-right">Volume</span>
              <span className="w-10 text-right">Reps</span>
              <span className="w-12 text-right">1RM</span>
            </div>
            {compared.map((x) => (
              <div key={x.exerciseId} className="grid grid-cols-[1fr_auto_auto_auto] items-baseline gap-x-3 px-4 py-2 text-sm">
                <span className="truncate">{x.name}</span>
                <ChangeText change={x.volumeChange} className="w-12 text-right" />
                <ChangeText change={x.repsChange} className="w-10 text-right" />
                <ChangeText change={x.max1RMChange} className="w-12 text-right" />
              </div>
            ))}
          </div>
        </Section>
      )}

      {stats.volumeByMuscle.length > 0 && (
        <Section title="Volume por grupo">
          <div className="space-y-3 rounded-2xl bg-zinc-900 px-4 py-3">
            {stats.volumeByMuscle.map((m) => (
              <BarRow key={m.muscle} label={MUSCLES[m.muscle] ?? m.muscle} value={m.volume} max={maxMuscle} text={`${formatNumber(m.volume, 0)} kg`} />
            ))}
          </div>
        </Section>
      )}

      {stats.fatigue.average !== null && (
        <Section title="Queda entre séries" aside={`média ${formatChange(stats.fatigue.average)}`}>
          <ul className="space-y-1 rounded-2xl bg-zinc-900 px-4 py-3 text-sm">
            {stats.fatigue.byExercise.map((f) => (
              <li key={f.exerciseId} className="flex justify-between gap-2">
                <span className="truncate text-zinc-300">{f.name}</span>
                <ChangeText change={f.drop} />
              </li>
            ))}
          </ul>
          <p className="mt-1 px-1 text-xs text-zinc-500">Reps da última série ÷ reps da primeira, com a mesma carga.</p>
        </Section>
      )}

      {hasDeviations ? (
        <Section title="Desvios da ficha">
          <ul className="space-y-1 rounded-2xl bg-zinc-900 px-4 py-3 text-sm">
            {deviations!.swapped.map((d) => (
              <li key={`${d.from}-${d.to}`}>⇄ {name(d.from)} → {name(d.to)}</li>
            ))}
            {deviations!.skipped.map((id) => (
              <li key={`s-${id}`}>⤼ Pulado: {name(id)}</li>
            ))}
            {deviations!.added.map((id) => (
              <li key={`a-${id}`}>+ Adicionado: {name(id)}</li>
            ))}
            {deviations!.removed.map((id) => (
              <li key={`r-${id}`}>− Não feito: {name(id)}</li>
            ))}
          </ul>
        </Section>
      ) : null}

      {(stats.markers.hard.length > 0 || stats.markers.increaseNext.length > 0) && (
        <Section title="Marcadores">
          <ul className="space-y-1 rounded-2xl bg-zinc-900 px-4 py-3 text-sm">
            {stats.markers.hard.map((id) => (
              <li key={`h-${id}`}>💀 Difícil: {name(id)}</li>
            ))}
            {stats.markers.increaseNext.map((id) => (
              <li key={`u-${id}`}>🆙 Subir carga: {name(id)}</li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

function SessionNote({ sessionId, initial }: { sessionId: string; initial: string }) {
  const [note, setNote] = useState(initial)
  const flush = useAutosave(note, (v) => updateSessionNote(sessionId, v))
  return (
    <Field label="Nota geral">
      <TextArea rows={2} placeholder="Como foi o treino, sensações, dores…" value={note} onChange={(e) => setNote(e.target.value)} onBlur={flush} />
    </Field>
  )
}
