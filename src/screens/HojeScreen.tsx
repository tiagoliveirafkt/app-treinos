import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useNow } from '../app/useNow.ts'
import { BottomSheet } from '../components/BottomSheet.tsx'
import { ScreenHeader } from '../components/ScreenHeader.tsx'
import { Button, Chip, Field, TextInput } from '../components/ui.tsx'
import { LOCATIONS } from '../db/catalog.ts'
import { startFreeSession, startSessionFromTemplate, useActiveSession, useSessions } from '../db/sessions.ts'
import { useTemplateItemCounts, useTemplates } from '../db/templates.ts'
import type { Location, WorkoutTemplate } from '../db/types.ts'
import { daysSince, formatDaysAgo, formatElapsed, formatTime } from '../domain/dates.ts'
import { buildSlots, nextTemplateId } from '../domain/rotation.ts'

function formatToday() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
}

export function HojeScreen() {
  const [today] = useState(formatToday)
  const navigate = useNavigate()
  const active = useActiveSession()
  const templates = useTemplates()
  const sessions = useSessions()
  const counts = useTemplateItemCounts()
  const [confirming, setConfirming] = useState<WorkoutTemplate | null>(null)
  const [freeOpen, setFreeOpen] = useState(false)
  const [starting, setStarting] = useState(false)

  const loading = active === undefined || templates === undefined || sessions === undefined

  const { next, ordered, lastByTemplate } = useMemo(() => {
    const all = templates ?? []
    const lastByTemplate = new Map<string, string>()
    for (const s of sessions ?? []) {
      if (!s.templateId) continue
      const prev = lastByTemplate.get(s.templateId)
      if (!prev || s.startedAt > prev) lastByTemplate.set(s.templateId, s.startedAt)
    }
    const nextId = nextTemplateId(all, sessions ?? [])
    const inRotation = buildSlots(all).flat()
    const outside = all
      .filter((t) => t.rotationOrder === null)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .map((t) => t.id)
    const byId = new Map(all.map((t) => [t.id, t]))
    return {
      next: nextId ? (byId.get(nextId) ?? null) : null,
      ordered: [...inRotation, ...outside].map((id) => byId.get(id)!),
      lastByTemplate,
    }
  }, [templates, sessions])

  const lastLabel = (t: WorkoutTemplate) => {
    const last = lastByTemplate.get(t.id)
    return last ? `última vez ${formatDaysAgo(daysSince(last))}` : 'nunca feito'
  }

  async function start(template: WorkoutTemplate) {
    if (starting) return
    setStarting(true)
    const id = await startSessionFromTemplate(template.id)
    navigate(`/treino/${id}`)
  }

  async function startFree(name: string, location: Location) {
    if (starting) return
    setStarting(true)
    const id = await startFreeSession(name, location)
    navigate(`/treino/${id}`)
  }

  return (
    <>
      <ScreenHeader title="Hoje" subtitle={today} />
      {loading ? null : (
        <div className="space-y-6">
          {active ? (
            <ActiveSessionCard id={active.id} name={active.name} startedAt={active.startedAt} />
          ) : next ? (
            <section className="rounded-3xl bg-emerald-950/60 p-5 ring-1 ring-emerald-800/60">
              <p className="text-sm font-medium text-emerald-300">Próximo treino</p>
              <h2 className="mt-1 text-2xl font-bold">{next.name}</h2>
              <p className="mt-1 text-sm text-zinc-400">
                {exerciseCount(counts?.get(next.id) ?? 0)} · {lastLabel(next)}
              </p>
              <Button variant="primary" className="mt-4 min-h-14 w-full text-lg" disabled={starting} onClick={() => start(next)}>
                Iniciar treino
              </Button>
            </section>
          ) : (
            <section className="rounded-3xl bg-zinc-900 p-5 text-zinc-400">
              Nenhuma ficha na rotação.{' '}
              <Link to="/biblioteca/fichas" className="font-medium text-emerald-400">
                Montar a rotação
              </Link>
            </section>
          )}

          {!active && (
            <Button variant="secondary" className="w-full" onClick={() => setFreeOpen(true)}>
              Treino livre (sem ficha)
            </Button>
          )}

          {ordered.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-400">{active ? 'Fichas' : 'Escolher outra ficha'}</h2>
                <Link to="/biblioteca/fichas" className="min-h-10 px-2 py-2 text-sm font-medium text-emerald-400">
                  Editar
                </Link>
              </div>
              <ul className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl bg-zinc-900">
                {ordered.map((t) => {
                  const body = (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{t.name}</span>
                        <span className="block text-xs text-zinc-500">{exerciseCount(counts?.get(t.id) ?? 0)}</span>
                      </span>
                      <span className="shrink-0 text-sm text-zinc-400">{lastLabel(t)}</span>
                    </>
                  )
                  return (
                    <li key={t.id}>
                      {active ? (
                        <div className="flex min-h-14 items-center gap-3 px-4 py-2">{body}</div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirming(t)}
                          className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:bg-zinc-800"
                        >
                          {body}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {confirming && (
        <BottomSheet title={`Iniciar ${confirming.name}?`} onClose={() => setConfirming(null)}>
          <p className="mb-4 text-sm text-zinc-400">
            {exerciseCount(counts?.get(confirming.id) ?? 0)} · {lastLabel(confirming)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setConfirming(null)}>Cancelar</Button>
            <Button variant="primary" disabled={starting} onClick={() => start(confirming)}>
              Iniciar
            </Button>
          </div>
        </BottomSheet>
      )}

      {freeOpen && <FreeWorkoutSheet onClose={() => setFreeOpen(false)} onStart={startFree} disabled={starting} />}
    </>
  )
}

const exerciseCount = (n: number) => (n === 0 ? 'sem exercícios' : `${n} ${n === 1 ? 'exercício' : 'exercícios'}`)

function ActiveSessionCard({ id, name, startedAt }: { id: string; name: string; startedAt: string }) {
  const now = useNow()
  return (
    <section className="rounded-3xl bg-emerald-950/60 p-5 ring-1 ring-emerald-800/60">
      <p className="text-sm font-medium text-emerald-300">Treino em andamento</p>
      <h2 className="mt-1 text-2xl font-bold">{name}</h2>
      <p className="mt-1 text-sm text-zinc-400">
        Começou às {formatTime(startedAt)} · {formatElapsed(now - new Date(startedAt).getTime())}
      </p>
      <Link
        to={`/treino/${id}`}
        className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl bg-emerald-600 text-lg font-semibold text-white active:bg-emerald-700"
      >
        Continuar treino
      </Link>
    </section>
  )
}

function FreeWorkoutSheet({
  onClose,
  onStart,
  disabled,
}: {
  onClose: () => void
  onStart: (name: string, location: Location) => void
  disabled: boolean
}) {
  const [name, setName] = useState('')
  const [location, setLocation] = useState<Location>('outdoor')
  return (
    <BottomSheet title="Treino livre" onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nome (opcional)">
          <TextInput placeholder="Treino livre" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-zinc-300">Onde</legend>
          <div className="flex gap-2">
            {(Object.entries(LOCATIONS) as [Location, string][]).map(([key, label]) => (
              <Chip key={key} selected={location === key} onClick={() => setLocation(key)}>
                {label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <Button variant="primary" className="w-full" disabled={disabled} onClick={() => onStart(name, location)}>
          Iniciar
        </Button>
      </div>
    </BottomSheet>
  )
}
