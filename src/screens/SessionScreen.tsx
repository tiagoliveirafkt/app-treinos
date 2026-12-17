import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useNow } from '../app/useNow.ts'
import { BottomSheet, SheetAction } from '../components/BottomSheet.tsx'
import { ExercisePicker } from '../components/ExercisePicker.tsx'
import { BackHeader, Button, EmptyState, Field, IconButton, TextArea } from '../components/ui.tsx'
import { useExercises } from '../db/exercises.ts'
import {
  addExerciseToSession,
  discardSession,
  finishSession,
  moveSessionExercise,
  removeSessionExercise,
  replaceSessionExercise,
  updateSessionExercise,
  useSessionDetail,
  type SessionDetail,
} from '../db/sessions.ts'
import { useTemplateItems } from '../db/templates.ts'
import type { Exercise, SessionExercise } from '../db/types.ts'
import { formatElapsed, formatTime } from '../domain/dates.ts'
import { formatSet } from '../domain/sets.ts'

export function SessionScreen() {
  const { sessionId } = useParams()
  const detail = useSessionDetail(sessionId)
  if (detail === undefined) return null
  if (detail === null) {
    return (
      <>
        <BackHeader to="/" title="Treino" />
        <EmptyState>Treino não encontrado.</EmptyState>
      </>
    )
  }
  return <SessionView detail={detail} />
}

type Status = 'done' | 'partial' | 'pending' | 'skipped'

function SessionView({ detail }: { detail: SessionDetail }) {
  const { session, items, setsByItem } = detail
  const navigate = useNavigate()
  const exercises = useExercises()
  const templateItems = useTemplateItems(session.templateId ?? undefined)
  const [menuFor, setMenuFor] = useState<SessionExercise | null>(null)
  const [picker, setPicker] = useState<'add' | { replace: SessionExercise } | null>(null)
  const [finishing, setFinishing] = useState(false)

  const exerciseById = useMemo(() => new Map((exercises ?? []).map((e) => [e.id, e])), [exercises])
  const plannedByExercise = useMemo(
    () => new Map((templateItems ?? []).map((t) => [t.exerciseId, t.plannedSets])),
    [templateItems],
  )

  const workSets = (item: SessionExercise) => (setsByItem.get(item.id) ?? []).filter((s) => !s.isWarmup)
  const statusOf = (item: SessionExercise): Status => {
    if (item.skipped) return 'skipped'
    const done = workSets(item).length
    const planned = plannedByExercise.get(item.exerciseId)
    if (done === 0) return 'pending'
    return planned === undefined || done >= planned ? 'done' : 'partial'
  }
  const totalSets = items.reduce((n, it) => n + workSets(it).length, 0)
  const selectedIds = useMemo(() => new Set(items.map((i) => i.exerciseId)), [items])

  async function togglePicked(exerciseId: string) {
    if (picker === 'add') {
      const existing = items.find((i) => i.exerciseId === exerciseId)
      if (existing) await removeSessionExercise(existing.id)
      else await addExerciseToSession(session.id, exerciseId)
    } else if (picker) {
      await replaceSessionExercise(picker.replace.id, exerciseId)
      setPicker(null)
    }
  }

  async function discard() {
    if (!window.confirm('Descartar este treino? As séries registradas serão apagadas.')) return
    await discardSession(session.id)
    navigate('/', { replace: true })
  }

  const finished = session.finishedAt !== null

  return (
    <>
      <BackHeader to="/" title={session.name} />
      <SessionClock startedAt={session.startedAt} finishedAt={session.finishedAt} totalSets={totalSets} />

      {items.length === 0 ? (
        <EmptyState>Nenhum exercício ainda. Adicione o primeiro.</EmptyState>
      ) : (
        <ol className="space-y-2">
          {items.map((item) => {
            const exercise = exerciseById.get(item.exerciseId)
            const status = statusOf(item)
            const sets = setsByItem.get(item.id) ?? []
            const planned = plannedByExercise.get(item.exerciseId)
            return (
              <li key={item.id} className="flex items-stretch overflow-hidden rounded-2xl bg-zinc-900">
                <Link
                  to={`/treino/${session.id}/${item.id}`}
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 active:bg-zinc-800"
                >
                  <StatusIcon status={status} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-medium ${status === 'skipped' ? 'text-zinc-500 line-through' : ''}`}>
                      {exercise?.name ?? 'Exercício removido'}
                    </span>
                    <span className="block truncate text-sm text-zinc-500">
                      {status === 'skipped'
                        ? 'pulado'
                        : sets.length === 0
                          ? planned
                            ? `${planned} séries planejadas`
                            : 'sem séries'
                          : exercise
                            ? sets.filter((s) => !s.isWarmup).map((s) => formatSet(s, exercise)).join(' · ') || 'só aquecimento'
                            : ''}
                    </span>
                  </span>
                  {planned !== undefined && status !== 'skipped' && (
                    <span className="shrink-0 text-sm tabular-nums text-zinc-400">
                      {workSets(item).length}/{planned}
                    </span>
                  )}
                </Link>
                <IconButton label="Opções do exercício" onClick={() => setMenuFor(item)} className="h-auto w-12 rounded-none text-xl">
                  ⋯
                </IconButton>
              </li>
            )
          })}
        </ol>
      )}

      <div className="mt-4 space-y-3">
        <Button className="w-full" onClick={() => setPicker('add')}>
          + Adicionar exercício
        </Button>
        {!finished && (
          <Button variant="primary" className="min-h-14 w-full text-lg" onClick={() => setFinishing(true)}>
            Finalizar treino
          </Button>
        )}
        <Button variant="ghost" className="w-full text-red-400" onClick={discard}>
          Descartar treino
        </Button>
      </div>

      {menuFor && (
        <ExerciseMenu
          item={menuFor}
          exercise={exerciseById.get(menuFor.exerciseId)}
          index={items.findIndex((i) => i.id === menuFor.id)}
          count={items.length}
          hasSets={(setsByItem.get(menuFor.id) ?? []).length > 0}
          onReplace={() => setPicker({ replace: menuFor })}
          onClose={() => setMenuFor(null)}
        />
      )}

      {picker && (
        <ExercisePicker
          exercises={exercises ?? []}
          selectedIds={picker === 'add' ? selectedIds : new Set([picker.replace.exerciseId])}
          onToggle={togglePicked}
          onClose={() => setPicker(null)}
          title={picker === 'add' ? 'Adicionar exercícios' : 'Trocar exercício'}
          doneLabel={picker === 'add' ? 'Concluir' : 'Cancelar'}
          location={session.location}
        />
      )}

      {finishing && (
        <FinishSheet
          initialNote={session.note ?? ''}
          onClose={() => setFinishing(false)}
          onFinish={async (note) => {
            await finishSession(session.id, note)
            navigate('/', { replace: true })
          }}
        />
      )}
    </>
  )
}

function SessionClock({
  startedAt,
  finishedAt,
  totalSets,
}: {
  startedAt: string
  finishedAt: string | null
  totalSets: number
}) {
  const now = useNow()
  const end = finishedAt ? new Date(finishedAt).getTime() : now
  return (
    <p className="-mt-3 mb-4 text-sm text-zinc-400">
      {finishedAt ? 'Feito às' : 'Começou às'} {formatTime(startedAt)} · {formatElapsed(end - new Date(startedAt).getTime())} ·{' '}
      {totalSets} {totalSets === 1 ? 'série' : 'séries'}
    </p>
  )
}

function StatusIcon({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    done: 'border-emerald-500 bg-emerald-600 text-white',
    partial: 'border-emerald-500 text-emerald-400',
    pending: 'border-zinc-600 text-transparent',
    skipped: 'border-zinc-700 text-zinc-500',
  }
  const symbol: Record<Status, string> = { done: '✓', partial: '•', pending: '', skipped: '–' }
  const label: Record<Status, string> = { done: 'feito', partial: 'em andamento', pending: 'pendente', skipped: 'pulado' }
  return (
    <span
      role="img"
      aria-label={label[status]}
      className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${styles[status]}`}
    >
      {symbol[status]}
    </span>
  )
}

function ExerciseMenu({
  item,
  exercise,
  index,
  count,
  hasSets,
  onReplace,
  onClose,
}: {
  item: SessionExercise
  exercise: Exercise | undefined
  index: number
  count: number
  hasSets: boolean
  onReplace: () => void
  onClose: () => void
}) {
  const run = (action: () => unknown) => async () => {
    await action()
    onClose()
  }
  return (
    <BottomSheet title={exercise?.name ?? 'Exercício'} onClose={onClose}>
      <SheetAction disabled={index === 0} onClick={run(() => moveSessionExercise(item.id, -1))}>
        ↑ Subir
      </SheetAction>
      <SheetAction disabled={index === count - 1} onClick={run(() => moveSessionExercise(item.id, 1))}>
        ↓ Descer
      </SheetAction>
      <SheetAction onClick={run(() => updateSessionExercise(item.id, { skipped: !item.skipped }))}>
        {item.skipped ? '↺ Desfazer pulo' : '⤼ Pular hoje'}
      </SheetAction>
      <SheetAction disabled={hasSets} onClick={run(onReplace)}>
        ⇄ Trocar por outro exercício
      </SheetAction>
      <SheetAction danger disabled={hasSets} onClick={run(() => removeSessionExercise(item.id))}>
        × Remover do treino
      </SheetAction>
      {hasSets && (
        <p className="px-3 pt-2 text-xs text-zinc-500">
          Para trocar ou remover, exclua antes as séries registradas (ou use “Pular hoje”).
        </p>
      )}
    </BottomSheet>
  )
}

function FinishSheet({
  initialNote,
  onClose,
  onFinish,
}: {
  initialNote: string
  onClose: () => void
  onFinish: (note: string) => Promise<void>
}) {
  const [note, setNote] = useState(initialNote)
  const [saving, setSaving] = useState(false)
  return (
    <BottomSheet title="Finalizar treino" onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nota geral (opcional)">
          <TextArea
            placeholder="Como foi o treino, sensações, dores…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={onClose}>Voltar</Button>
          <Button
            variant="primary"
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              await onFinish(note)
            }}
          >
            Finalizar
          </Button>
        </div>
      </div>
    </BottomSheet>
  )
}
