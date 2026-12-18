import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { unlockAudio } from '../app/alerts.ts'
import { restTimer, useRestTimer } from '../app/restTimer.ts'
import { useAutosave } from '../app/useAutosave.ts'
import { BottomSheet } from '../components/BottomSheet.tsx'
import { NumberStepper } from '../components/NumberStepper.tsx'
import { SetStopwatch } from '../components/SetStopwatch.tsx'
import { BackHeader, Button, Chip, EmptyState, Field, TextArea, TextInput, Toggle } from '../components/ui.tsx'
import { useExercise, useExercises } from '../db/exercises.ts'
import { useBodyweightAt, useExerciseRecords } from '../db/history.ts'
import { deleteSet, logSet, updateSessionExercise, updateSet, useLastRecord, useSessionDetail, type SessionDetail } from '../db/sessions.ts'
import { useTemplateItems } from '../db/templates.ts'
import type { Effort, Exercise, SessionExercise, SetEntry } from '../db/types.ts'
import { daysSince, formatDaysAgo, formatTime } from '../domain/dates.ts'
import type { ExerciseRecord } from '../domain/lastRecord.ts'
import { formatDecimal, parseDecimal } from '../domain/numbers.ts'
import { formatClock } from '../domain/timers.ts'
import { suggestGoal } from '../metrics/goal.ts'
import { RECORD_LABELS, newSetRecordKinds, type RecordKind } from '../metrics/records.ts'
import {
  EFFORTS,
  canEnterPlates,
  formatSet,
  fromInput,
  isValidSet,
  prefillNextSet,
  showsDuration,
  showsLoad,
  showsReps,
  toInput,
  type SetInput,
  type SetValues,
} from '../domain/sets.ts'

export function SessionExerciseScreen() {
  const { sessionId, itemId } = useParams()
  const detail = useSessionDetail(sessionId)
  const item = detail?.items.find((i) => i.id === itemId)
  const exercise = useExercise(item?.exerciseId)

  if (detail === undefined || (item && exercise === undefined)) return null
  if (detail === null || !item || !exercise) {
    return (
      <>
        <BackHeader to={sessionId ? `/treino/${sessionId}` : '/'} title="Exercício" />
        <EmptyState>Exercício não encontrado neste treino.</EmptyState>
      </>
    )
  }
  return <ExerciseLogger key={item.id} detail={detail} item={item} exercise={exercise} />
}

function ExerciseLogger({ detail, item, exercise }: { detail: SessionDetail; item: SessionExercise; exercise: Exercise }) {
  const { session } = detail
  const sets = useMemo(() => detail.setsByItem.get(item.id) ?? [], [detail, item.id])
  const last = useLastRecord(exercise.id, session)
  const templateItems = useTemplateItems(session.templateId ?? undefined)
  const exercises = useExercises()
  const [editing, setEditing] = useState<SetEntry | null>(null)
  const [saved, setSaved] = useState<{ count: number; records: RecordKind[] } | null>(null)
  const [useGoalValues, setUseGoalValues] = useState(false)
  const records = useExerciseRecords(exercise.id, session)
  const bodyweightAt = useBodyweightAt()
  const rest = useRestTimer()
  const restRunning = rest?.sessionId === session.id && rest.endedAt === null
  const finished = session.finishedAt !== null

  const planned = templateItems?.find((t) => t.exerciseId === exercise.id)?.plannedSets
  const workCount = sets.filter((s) => !s.isWarmup).length
  const prefill = useMemo(() => prefillNextSet(sets, last?.sets ?? [], exercise), [sets, last, exercise])
  const goal = useMemo(
    () =>
      suggestGoal(
        last ? { sets: last.sets, effort: last.sessionExercise.effort, increaseNext: last.sessionExercise.increaseNext } : null,
        exercise,
      ),
    [last, exercise],
  )
  const goalApplied = useGoalValues && goal !== null && workCount === 0

  const index = detail.items.findIndex((i) => i.id === item.id)
  const next = detail.items.slice(index + 1).find((i) => !i.skipped)
  const nextName = next && exercises?.find((e) => e.id === next.exerciseId)?.name

  // Aviso curto de "salvo" (ou de recorde) depois de cada série.
  useEffect(() => {
    if (!saved) return
    const id = setTimeout(() => setSaved(null), saved.records.length ? 4000 : 1800)
    return () => clearTimeout(id)
  }, [saved])

  async function save(values: SetValues, isWarmup: boolean) {
    const bw = bodyweightAt?.(session.startedAt) ?? null
    const broken = records ? newSetRecordKinds({ ...values, isWarmup }, sets, exercise, bw, records) : []
    await logSet(item.id, values, isWarmup, restTimer.takeForSet(session.id))
    navigator.vibrate?.(broken.length ? [60, 60, 60, 60, 160] : 30)
    setSaved({ count: sets.length + 1, records: broken })
  }

  return (
    <>
      <BackHeader to={`/treino/${session.id}`} title={exercise.name} />
      <p className="-mt-3 mb-4 text-sm text-zinc-400">
        {planned ? `Série ${Math.min(workCount + 1, planned)} de ${planned}` : `${workCount} ${workCount === 1 ? 'série' : 'séries'}`}
        {item.skipped && ' · pulado'}
      </p>

      <div className="space-y-4">
        {last !== undefined && <LastRecordCard record={last} exercise={exercise} />}

        {goal && !finished && (
          <section className="flex items-center gap-3 rounded-2xl border border-emerald-800/60 bg-emerald-950/40 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-emerald-300">
                🎯 Meta de hoje · {goal.reason === 'increase_next' ? 'você marcou 🆙' : 'da última vez foi fácil'}
              </p>
              <p className="text-lg font-bold tabular-nums">{formatSet(goal.values, exercise)}</p>
            </div>
            {workCount === 0 && (
              <Button variant={goalApplied ? 'secondary' : 'primary'} onClick={() => setUseGoalValues(!goalApplied)}>
                {goalApplied ? 'Desfazer' : 'Usar'}
              </Button>
            )}
          </section>
        )}

        {(exercise.techniqueNote || exercise.machineSetting) && (
          <section className="space-y-1 rounded-2xl bg-zinc-900 px-4 py-3 text-sm">
            {exercise.techniqueNote && (
              <p>
                <span className="text-zinc-500">Dica: </span>
                {exercise.techniqueNote}
              </p>
            )}
            {exercise.machineSetting && (
              <p>
                <span className="text-zinc-500">Regulagem: </span>
                {item.machineSetting || exercise.machineSetting}
              </p>
            )}
          </section>
        )}

        {sets.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold text-zinc-400">Hoje</h2>
            <ol className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl bg-zinc-900">
              {sets.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(s)}
                    className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left active:bg-zinc-800"
                  >
                    <span className="w-6 text-sm font-semibold text-zinc-500">{s.isWarmup ? 'aq' : sets.filter((x) => !x.isWarmup).indexOf(s) + 1}</span>
                    <span className={`flex-1 text-lg font-semibold tabular-nums ${s.isWarmup ? 'text-zinc-400' : ''}`}>
                      {formatSet(s, exercise)}
                    </span>
                    {s.restSec !== null && (
                      <span className="text-xs tabular-nums text-zinc-500" title="Descanso antes da série">
                        ⏱ {formatClock(s.restSec)}
                      </span>
                    )}
                    <span className="text-xs text-zinc-500">{formatTime(s.loggedAt)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="rounded-3xl bg-zinc-900 p-4">
          {last !== undefined && (
            <SetForm
              key={`${sets.length}-${goalApplied}`}
              exercise={exercise}
              initial={toInput(goalApplied ? goal.values : prefill, exercise)}
              submitLabel="Salvar série"
              onSubmit={save}
              withStopwatch
            />
          )}
          {saved &&
            (saved.records.length > 0 ? (
              <p role="status" className="mt-3 rounded-xl bg-amber-500/15 px-3 py-2 text-center font-semibold text-amber-300">
                🏆 Recorde: {saved.records.map((k) => RECORD_LABELS[k]).join(', ')}!
              </p>
            ) : (
              <p role="status" className="mt-3 text-center text-sm font-medium text-emerald-400">
                ✓ Série salva
              </p>
            ))}
          {!finished && (
            <Button
              className="mt-3 w-full"
              onClick={() => {
                unlockAudio()
                restTimer.start(session.id, item.id, exercise.restTargetSec)
              }}
            >
              {restRunning ? '↺ Reiniciar descanso' : '⏱ Iniciar descanso'}
              {exercise.restTargetSec !== null && (
                <span className="font-normal text-zinc-400"> · alvo {formatClock(exercise.restTargetSec)}</span>
              )}
            </Button>
          )}
        </section>

        <SessionExerciseDetails item={item} exercise={exercise} />

        {next ? (
          <Link
            to={`/treino/${session.id}/${next.id}`}
            replace
            className="flex min-h-14 w-full items-center justify-center rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700"
          >
            Próximo: {nextName ?? 'exercício'} →
          </Link>
        ) : (
          <Link
            to={`/treino/${session.id}`}
            className="flex min-h-14 w-full items-center justify-center rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700"
          >
            Voltar ao treino
          </Link>
        )}
      </div>

      {editing && (
        <BottomSheet title="Corrigir série" onClose={() => setEditing(null)}>
          <SetForm
            key={editing.id}
            exercise={exercise}
            initial={toInput(editing, exercise)}
            initialWarmup={editing.isWarmup}
            submitLabel="Salvar alterações"
            onSubmit={async (values, isWarmup) => {
              await updateSet(editing.id, values, isWarmup)
              setEditing(null)
            }}
          />
          <Button
            variant="ghost"
            className="mt-2 w-full text-red-400"
            onClick={async () => {
              await deleteSet(editing.id)
              setEditing(null)
            }}
          >
            Excluir série
          </Button>
        </BottomSheet>
      )}
    </>
  )
}

function LastRecordCard({ record, exercise }: { record: ExerciseRecord | null; exercise: Exercise }) {
  if (!record) {
    return <p className="rounded-2xl bg-zinc-900 px-4 py-3 text-sm text-zinc-400">Primeira vez neste exercício.</p>
  }
  const history = (
    <Link to={`/evolucao/exercicio/${exercise.id}`} className="ml-auto shrink-0 text-sm font-medium text-emerald-400">
      Histórico →
    </Link>
  )
  const { session, sessionExercise: se, sets } = record
  return (
    <section className="rounded-2xl bg-zinc-900 px-4 py-3">
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-zinc-400">
        <span>Última vez · {formatDaysAgo(daysSince(session.startedAt))}</span>
        {se.effort && <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">{EFFORTS[se.effort]}</span>}
        {se.increaseNext && <span className="rounded-md bg-emerald-900 px-1.5 py-0.5 text-xs text-emerald-300">🆙 subir carga</span>}
        {history}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-semibold tabular-nums">
        {sets.map((s) => (
          <span key={s.id} className={s.isWarmup ? 'font-normal text-zinc-500' : ''}>
            {s.isWarmup && 'aq '}
            {formatSet(s, exercise)}
          </span>
        ))}
      </p>
      {se.note && <p className="mt-1 text-sm text-zinc-400 italic">“{se.note}”</p>}
    </section>
  )
}

/** Formulário de uma série: novo registro ou correção. */
function SetForm({
  exercise,
  initial,
  initialWarmup = false,
  submitLabel,
  onSubmit,
  withStopwatch = false,
}: {
  exercise: Exercise
  initial: SetInput
  initialWarmup?: boolean
  submitLabel: string
  onSubmit: (values: SetValues, isWarmup: boolean) => Promise<void>
  /** Série por tempo: botão que abre o cronômetro e preenche os segundos. */
  withStopwatch?: boolean
}) {
  const [input, setInput] = useState(initial)
  const [warmup, setWarmup] = useState(initialWarmup)
  const [saving, setSaving] = useState(false)
  const [timing, setTiming] = useState(false)
  const set = (patch: Partial<SetInput>) => setInput((i) => ({ ...i, ...patch }))

  const values = fromInput(input, exercise)
  const valid = isValidSet(values, exercise)
  const bar = exercise.barWeightKg ?? 0

  function togglePlates() {
    const load = parseDecimal(input.load)
    const converted = load === null ? null : input.plates ? load + bar : Math.max(0, load - bar)
    set({ plates: !input.plates, load: formatDecimal(converted) })
  }

  const loadLabel = exercise.usesBodyweight
    ? 'Carga extra (kg)'
    : input.plates
      ? `Anilhas (kg) + ${formatDecimal(bar)} da barra`
      : 'Carga total (kg)'

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!valid || saving) return
        setSaving(true)
        try {
          await onSubmit(values, warmup)
        } finally {
          setSaving(false)
        }
      }}
    >
      {showsLoad(exercise) && (
        <div>
          <NumberStepper
            label={loadLabel}
            value={input.load}
            onChange={(load) => set({ load })}
            step={2.5}
            decimal
            placeholder={exercise.usesBodyweight ? 'Sem carga' : 'kg'}
          />
          {canEnterPlates(exercise) && input.plates && values.loadKg !== null && (
            <p className="mt-1 text-center text-xs text-zinc-500">Total: {formatDecimal(values.loadKg)} kg</p>
          )}
        </div>
      )}
      {showsReps(exercise) && (
        <NumberStepper label="Repetições" value={input.reps} onChange={(reps) => set({ reps })} step={1} min={1} />
      )}
      {showsDuration(exercise) && (
        <div className="space-y-2">
          <NumberStepper label="Tempo (segundos)" value={input.duration} onChange={(duration) => set({ duration })} step={5} min={5} />
          {withStopwatch && (
            <Button
              className="w-full"
              onClick={() => {
                unlockAudio()
                setTiming(true)
              }}
            >
              ⏱ Cronometrar série
            </Button>
          )}
        </div>
      )}
      {timing && (
        <SetStopwatch
          title={exercise.name}
          targetSec={parseDecimal(input.duration)}
          onCancel={() => setTiming(false)}
          onStop={(seconds) => {
            set({ duration: String(seconds) })
            setTiming(false)
          }}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Chip selected={warmup} onClick={() => setWarmup(!warmup)}>
          Aquecimento
        </Chip>
        {canEnterPlates(exercise) && (
          <Chip selected={input.plates} onClick={togglePlates}>
            Só anilhas
          </Chip>
        )}
      </div>

      <Button type="submit" variant="primary" disabled={!valid || saving} className="min-h-14 w-full text-lg">
        {warmup && submitLabel === 'Salvar série' ? 'Salvar aquecimento' : submitLabel}
      </Button>
    </form>
  )
}

/** Esforço, subir carga, nota do dia e regulagem usada hoje. */
function SessionExerciseDetails({ item, exercise }: { item: SessionExercise; exercise: Exercise }) {
  const [note, setNote] = useState(item.note ?? '')
  const [setting, setSetting] = useState(item.machineSetting ?? '')
  const flushNote = useAutosave(note, (v) => updateSessionExercise(item.id, { note: v.trim() || null }))
  const flushSetting = useAutosave(setting, (v) => updateSessionExercise(item.id, { machineSetting: v.trim() || null }))

  return (
    <section className="space-y-4 rounded-2xl bg-zinc-900 p-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-zinc-300">Esforço</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(EFFORTS) as [Effort, string][]).map(([key, label]) => (
            <Chip
              key={key}
              selected={item.effort === key}
              onClick={() => updateSessionExercise(item.id, { effort: item.effort === key ? null : key })}
            >
              {label}
            </Chip>
          ))}
        </div>
      </fieldset>
      <Toggle
        checked={item.increaseNext}
        onChange={(increaseNext) => updateSessionExercise(item.id, { increaseNext })}
        label="🆙 Subir carga na próxima"
      />
      <Field label="Nota do dia">
        <TextArea
          rows={2}
          placeholder="Sensações, dores…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={flushNote}
        />
      </Field>
      {exercise.measureType !== 'time' && (
        <Field label="Regulagem usada hoje">
          <TextInput
            placeholder={exercise.machineSetting ?? 'Ex.: banco 3'}
            value={setting}
            onChange={(e) => setSetting(e.target.value)}
            onBlur={flushSetting}
          />
        </Field>
      )}
    </section>
  )
}
