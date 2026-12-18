import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { restTimer } from '../app/restTimer.ts'
import { useNow } from '../app/useNow.ts'
import { BottomSheet, SheetAction } from '../components/BottomSheet.tsx'
import { ExercisePicker } from '../components/ExercisePicker.tsx'
import { SortableList } from '../components/SortableList.tsx'
import { BackHeader, Button, EmptyState, Field, IconButton, TextArea } from '../components/ui.tsx'
import { BLOCKS, CORE_CATEGORIES, CORE_MUSCLE } from '../db/catalog.ts'
import { addCoreExercise, addCoreSuggestion, moveToBlock, swapCoreSuggestion, useCoreLastDone } from '../db/core.ts'
import { useExercises } from '../db/exercises.ts'
import { bundleFromDetail, useBodyweightAt, usePreviousTemplateVolume } from '../db/history.ts'
import {
  addExerciseToSession,
  discardSession,
  finishSession,
  removeSessionExercise,
  reorderSessionExercise,
  replaceSessionExercise,
  updateSessionExercise,
  useSessionDetail,
  type SessionDetail,
} from '../db/sessions.ts'
import { useTemplateItems } from '../db/templates.ts'
import type { Exercise, SessionBlock, SessionExercise } from '../db/types.ts'
import { daysSince, formatDaysAgo, formatElapsed, formatTime } from '../domain/dates.ts'
import { formatNumber, formatPercent } from '../domain/numbers.ts'
import { formatSet } from '../domain/sets.ts'
import { sessionVolume } from '../metrics/base.ts'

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
type PickerMode = 'add' | 'addCore' | { replace: SessionExercise }

const BLOCK_ORDER: SessionBlock[] = ['skill', 'main', 'core_finisher']
const isCore = (item: SessionExercise) => item.block !== 'main'

/** Nome do grupo do finalizador pelo tamanho: biset, triset, circuito. */
function supersetName(count: number): string | null {
  if (count === 2) return 'biset'
  if (count === 3) return 'triset'
  if (count > 3) return 'circuito'
  return null
}

function SessionView({ detail }: { detail: SessionDetail }) {
  const { session, items, setsByItem } = detail
  const navigate = useNavigate()
  const exercises = useExercises()
  const templateItems = useTemplateItems(session.templateId ?? undefined)
  const [menuFor, setMenuFor] = useState<SessionExercise | null>(null)
  const [picker, setPicker] = useState<PickerMode | null>(null)
  const [finishing, setFinishing] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const coreLastDone = useCoreLastDone(session)
  const previousVolume = usePreviousTemplateVolume(session)
  const bodyweightAt = useBodyweightAt()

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
  const coreExercises = useMemo(() => (exercises ?? []).filter((e) => e.primaryMuscle === CORE_MUSCLE), [exercises])
  const hasCore = items.some(isCore)
  const finished = session.finishedAt !== null
  const volume = useMemo(
    () => sessionVolume(bundleFromDetail(detail, exerciseById), bodyweightAt?.(session.startedAt) ?? null),
    [detail, exerciseById, bodyweightAt, session.startedAt],
  )

  async function togglePicked(exerciseId: string) {
    if (picker === 'add' || picker === 'addCore') {
      const existing = items.find((i) => i.exerciseId === exerciseId)
      if (existing) await removeSessionExercise(existing.id)
      else if (picker === 'add') await addExerciseToSession(session.id, exerciseId)
      else await addCoreExercise(session.id, exerciseById.get(exerciseId)!)
    } else if (picker) {
      await replaceSessionExercise(picker.replace.id, exerciseId)
      setPicker(null)
    }
  }

  async function discard() {
    if (!window.confirm('Descartar este treino? As séries registradas serão apagadas.')) return
    await discardSession(session.id)
    restTimer.clear(session.id)
    navigate('/', { replace: true })
  }

  async function suggestCore() {
    const added = await addCoreSuggestion(session.id)
    setNotice(added === 0 ? 'Nenhum exercício de core disponível hoje pelas regras. Adicione à mão.' : null)
  }

  function subtitle(item: SessionExercise, exercise: Exercise | undefined, status: Status): string {
    const sets = setsByItem.get(item.id) ?? []
    if (status === 'skipped') return 'pulado'
    if (sets.length > 0) {
      return exercise ? sets.filter((s) => !s.isWarmup).map((s) => formatSet(s, exercise)).join(' · ') || 'só aquecimento' : ''
    }
    if (isCore(item) && exercise) {
      const last = coreLastDone?.get(exercise.id)
      return [
        exercise.coreCategory ? CORE_CATEGORIES[exercise.coreCategory] : null,
        last ? `última vez ${formatDaysAgo(daysSince(last))}` : 'nunca feito',
      ]
        .filter(Boolean)
        .join(' · ')
    }
    const planned = plannedByExercise.get(item.exerciseId)
    return planned ? `${planned} séries planejadas` : 'sem séries'
  }

  return (
    <>
      <BackHeader to="/" title={session.name} />
      <SessionClock startedAt={session.startedAt} finishedAt={session.finishedAt} totalSets={totalSets} />
      {previousVolume ? (
        <LiveProgress volume={volume} previous={previousVolume} />
      ) : (
        volume > 0 && <p className="-mt-2 mb-4 text-sm text-zinc-500">Volume {formatNumber(volume, 0)} kg</p>
      )}
      {finished && (
        <Link
          to={`/historico/${session.id}`}
          className="mb-4 flex min-h-12 items-center justify-center rounded-xl bg-zinc-900 font-semibold text-emerald-400 active:bg-zinc-800"
        >
          Ver resumo e estatísticas →
        </Link>
      )}

      {items.length === 0 && <EmptyState>Nenhum exercício ainda. Adicione o primeiro.</EmptyState>}

      {BLOCK_ORDER.map((block) => {
        const blockItems = items.filter((i) => i.block === block)
        if (blockItems.length === 0) return null
        const group = block === 'core_finisher' ? supersetName(blockItems.length) : null
        return (
          <section key={block} className="mb-4">
            {hasCore && (
              <h2 className="mb-2 flex items-baseline gap-2 px-1 text-sm font-semibold uppercase tracking-wide text-zinc-400">
                {BLOCKS[block]}
                {group && <span className="font-normal normal-case tracking-normal text-zinc-500">· {group}, em sequência</span>}
              </h2>
            )}
            <SortableList
              items={blockItems}
              getKey={(item) => item.id}
              onReorder={reorderSessionExercise}
              className={`space-y-2 ${group ? 'border-l-2 border-emerald-700/60 pl-2' : ''}`}
              renderItem={(item, { dragging }) => {
                const exercise = exerciseById.get(item.exerciseId)
                const status = statusOf(item)
                const planned = plannedByExercise.get(item.exerciseId)
                return (
                  <div
                    className={`flex items-stretch overflow-hidden rounded-2xl ${dragging ? 'bg-zinc-800 ring-2 ring-emerald-500/70' : 'bg-zinc-900'}`}
                  >
                    <Link
                      to={`/treino/${session.id}/${item.id}`}
                      draggable={false}
                      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 active:bg-zinc-800"
                    >
                      <StatusIcon status={status} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`truncate font-medium ${status === 'skipped' ? 'text-zinc-500 line-through' : ''}`}>
                            {exercise?.name ?? 'Exercício removido'}
                          </span>
                          {item.suggested && (
                            <span className="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-300">
                              sugerido
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-sm text-zinc-500">{subtitle(item, exercise, status)}</span>
                      </span>
                      {planned !== undefined && status !== 'skipped' && !isCore(item) && (
                        <span className="shrink-0 text-sm tabular-nums text-zinc-400">
                          {workSets(item).length}/{planned}
                        </span>
                      )}
                    </Link>
                    <IconButton label="Opções do exercício" onClick={() => setMenuFor(item)} className="h-auto w-12 rounded-none text-xl">
                      ⋯
                    </IconButton>
                  </div>
                )
              }}
            />
          </section>
        )
      })}

      {!finished && !hasCore && (
        <div className="mb-4 rounded-2xl border border-dashed border-zinc-700 p-4">
          <p className="font-medium">Core do dia</p>
          <p className="mb-3 text-sm text-zinc-500">
            2 ou 3 exercícios escolhidos pelo foco da ficha, sem repetir o treino anterior.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="primary" onClick={suggestCore}>
              Sugerir core
            </Button>
            <Button onClick={() => setPicker('addCore')}>Escolher</Button>
          </div>
          {notice && <p className="mt-2 text-sm text-amber-300">{notice}</p>}
        </div>
      )}

      <div className="mt-4 space-y-3">
        <div className={`grid gap-2 ${hasCore ? 'grid-cols-2' : ''}`}>
          <Button onClick={() => setPicker('add')}>+ Exercício</Button>
          {hasCore && <Button onClick={() => setPicker('addCore')}>+ Core</Button>}
        </div>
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
          hasSets={(setsByItem.get(menuFor.id) ?? []).length > 0}
          onReplace={() => setPicker({ replace: menuFor })}
          onNoAlternative={() => setNotice('Não há outra sugestão de core para hoje.')}
          onClose={() => setMenuFor(null)}
        />
      )}

      {picker && (
        <ExercisePicker
          exercises={picker === 'addCore' || (typeof picker === 'object' && isCore(picker.replace)) ? coreExercises : (exercises ?? [])}
          selectedIds={typeof picker === 'object' ? new Set([picker.replace.exerciseId]) : selectedIds}
          onToggle={togglePicked}
          onClose={() => setPicker(null)}
          title={picker === 'add' ? 'Adicionar exercícios' : picker === 'addCore' ? 'Adicionar ao core' : 'Trocar exercício'}
          doneLabel={typeof picker === 'object' ? 'Cancelar' : 'Concluir'}
          location={session.location}
        />
      )}

      {finishing && (
        <FinishSheet
          initialNote={session.note ?? ''}
          onClose={() => setFinishing(false)}
          onFinish={async (note) => {
            await finishSession(session.id, note)
            restTimer.clear(session.id)
            navigate(`/historico/${session.id}`, { replace: true })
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

/** Volume de hoje ÷ volume da última sessão da mesma ficha. */
function LiveProgress({ volume, previous }: { volume: number; previous: number }) {
  const ratio = volume / previous
  return (
    <div className="-mt-2 mb-4">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-zinc-400">
          Volume {formatNumber(volume, 0)} de {formatNumber(previous, 0)} kg
        </span>
        <span className={`font-semibold tabular-nums ${ratio >= 1 ? 'text-emerald-400' : 'text-zinc-300'}`}>
          {formatPercent(ratio)} da última vez
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
    </div>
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
  hasSets,
  onReplace,
  onNoAlternative,
  onClose,
}: {
  item: SessionExercise
  exercise: Exercise | undefined
  hasSets: boolean
  onReplace: () => void
  onNoAlternative: () => void
  onClose: () => void
}) {
  const run = (action: () => unknown) => async () => {
    await action()
    onClose()
  }
  return (
    <BottomSheet title={exercise?.name ?? 'Exercício'} onClose={onClose}>
      <SheetAction onClick={run(() => updateSessionExercise(item.id, { skipped: !item.skipped }))}>
        {item.skipped ? '↺ Desfazer pulo' : '⤼ Pular hoje'}
      </SheetAction>
      {isCore(item) && (
        <SheetAction
          disabled={hasSets}
          onClick={run(async () => {
            if (!(await swapCoreSuggestion(item.id))) onNoAlternative()
          })}
        >
          ⟳ Outra sugestão de core
        </SheetAction>
      )}
      <SheetAction disabled={hasSets} onClick={run(onReplace)}>
        ⇄ Trocar por outro exercício
      </SheetAction>
      {BLOCK_ORDER.filter((b) => b !== item.block).map((b) => (
        <SheetAction key={b} onClick={run(() => moveToBlock(item.id, b))}>
          ↕ Mover para {BLOCKS[b].toLowerCase()}
        </SheetAction>
      ))}
      <SheetAction danger disabled={hasSets} onClick={run(() => removeSessionExercise(item.id))}>
        × Remover do treino
      </SheetAction>
      {hasSets && (
        <p className="px-3 pt-2 text-xs text-zinc-500">
          Para trocar ou remover, exclua antes as séries registradas (ou use “Pular hoje”).
        </p>
      )}
      <p className="px-3 pt-2 text-xs text-zinc-500">Para mudar a ordem, segure o exercício na lista e arraste.</p>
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
