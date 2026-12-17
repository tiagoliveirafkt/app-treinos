import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'
import { useTemplates } from '../db/templates.ts'
import { buildSlots } from '../domain/rotation.ts'

function formatToday() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
}

export function HojeScreen() {
  const [today] = useState(formatToday)
  const templates = useTemplates()

  const slots = useMemo(() => {
    const byId = new Map((templates ?? []).map((t) => [t.id, t.name]))
    return buildSlots(templates ?? []).map((ids) => ids.map((id) => byId.get(id)).join(' / '))
  }, [templates])

  return (
    <>
      <ScreenHeader title="Hoje" subtitle={today} />
      <div className="space-y-4">
        <Placeholder phase={3}>
          Próximo treino sugerido pela rotação, dias desde o último treino de cada ficha e atalho
          para treino livre.
        </Placeholder>
        <section className="rounded-2xl bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-400">Rotação</h2>
            <Link to="/biblioteca/fichas" className="min-h-10 px-2 py-2 text-sm font-medium text-emerald-400">
              Editar
            </Link>
          </div>
          {templates !== undefined && slots.length === 0 ? (
            <p className="mt-2 text-zinc-500">Nenhuma ficha na rotação.</p>
          ) : (
            <ol className="mt-2 space-y-2">
              {slots.map((name, i) => (
                <li key={name + i} className="flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-300">
                    {i + 1}
                  </span>
                  {name}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  )
}
