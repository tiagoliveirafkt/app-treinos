import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { LibraryTabs } from '../components/LibraryTabs.tsx'
import { Button, EmptyState, IconButton, TextInput } from '../components/ui.tsx'
import {
  createTemplate,
  moveRotationSlot,
  useTemplateItemCounts,
  useTemplates,
} from '../db/templates.ts'
import type { WorkoutTemplate } from '../db/types.ts'
import { buildSlots } from '../domain/rotation.ts'

export function FichasScreen() {
  const templates = useTemplates()
  const counts = useTemplateItemCounts()
  const navigate = useNavigate()
  const [newName, setNewName] = useState('')

  const { slots, outside } = useMemo(() => {
    const all = templates ?? []
    const byId = new Map(all.map((t) => [t.id, t]))
    const slots = buildSlots(all).map((ids) => ids.map((id) => byId.get(id)!))
    const outside = all
      .filter((t) => t.rotationOrder === null)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return { slots, outside }
  }, [templates])

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    const id = await createTemplate(newName)
    setNewName('')
    navigate(`/biblioteca/fichas/${id}`)
  }

  const countLabel = (t: WorkoutTemplate) => {
    const n = counts?.get(t.id) ?? 0
    return n === 0 ? 'sem exercícios' : `${n} ${n === 1 ? 'exercício' : 'exercícios'}`
  }

  return (
    <>
      <header className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Biblioteca</h1>
      </header>
      <LibraryTabs />

      <section>
        <h2 className="mb-1 text-sm font-semibold text-zinc-400">Rotação</h2>
        <p className="mb-3 text-xs text-zinc-500">
          O próximo treino segue esta ordem. Fichas no mesmo lugar se alternam a cada rodada.
        </p>
        {templates !== undefined && slots.length === 0 ? (
          <EmptyState>Nenhuma ficha na rotação. Abra uma ficha para incluí-la.</EmptyState>
        ) : (
          <ol className="space-y-2">
            {slots.map((slot, i) => (
              <li key={slot[0].id} className="flex items-center gap-2 rounded-2xl bg-zinc-900 py-1.5 pr-1.5 pl-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  {slot.map((t) => (
                    <Link
                      key={t.id}
                      to={`/biblioteca/fichas/${t.id}`}
                      className="block rounded-lg px-2 py-1.5 active:bg-zinc-800"
                    >
                      <span className="block truncate font-medium">{t.name}</span>
                      <span className="block text-xs text-zinc-500">{countLabel(t)}</span>
                    </Link>
                  ))}
                  {slot.length > 1 && (
                    <span className="block px-2 pb-1 text-xs text-emerald-400">Alternam a cada rodada</span>
                  )}
                </div>
                <div className="flex flex-col">
                  <IconButton label="Subir na rotação" disabled={i === 0} onClick={() => moveRotationSlot(i, -1)}>
                    ↑
                  </IconButton>
                  <IconButton
                    label="Descer na rotação"
                    disabled={i === slots.length - 1}
                    onClick={() => moveRotationSlot(i, 1)}
                  >
                    ↓
                  </IconButton>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {outside.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-sm font-semibold text-zinc-400">Fora da rotação</h2>
          <ul className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl bg-zinc-900">
            {outside.map((t) => (
              <li key={t.id}>
                <Link to={`/biblioteca/fichas/${t.id}`} className="block px-4 py-3 active:bg-zinc-800">
                  <span className="block truncate font-medium">{t.name}</span>
                  <span className="block text-xs text-zinc-500">{countLabel(t)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form onSubmit={create} className="mt-6 flex gap-2">
        <div className="flex-1">
          <TextInput
            placeholder="Nome da nova ficha"
            aria-label="Nome da nova ficha"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" disabled={!newName.trim()}>
          Criar
        </Button>
      </form>
    </>
  )
}
