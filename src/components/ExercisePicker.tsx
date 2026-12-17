import { useEffect, useMemo, useState } from 'react'
import { LOCATIONS, MUSCLES } from '../db/catalog.ts'
import type { Exercise, Location } from '../db/types.ts'
import { EMPTY_FILTER, filterExercises } from '../domain/exerciseFilter.ts'
import { ExerciseSummary } from './ExerciseSummary.tsx'
import { Button, Chip, EmptyState, TextInput } from './ui.tsx'

/**
 * Tela cheia para escolher exercícios. Tocar marca ou desmarca; fica aberta
 * para escolher vários de uma vez. Com `location` fora da academia, começa mostrando só o
 * que dá para fazer ali ("o que posso fazer hoje").
 */
export function ExercisePicker({
  exercises,
  selectedIds,
  onToggle,
  onClose,
  title = 'Adicionar exercícios',
  doneLabel = 'Concluir',
  location,
}: {
  exercises: Exercise[]
  selectedIds: Set<string>
  onToggle: (exerciseId: string) => void
  onClose: () => void
  title?: string
  doneLabel?: string
  location?: Location
}) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<string | null>(null)
  const [onlyHere, setOnlyHere] = useState(location !== undefined && location !== 'gym')
  const visible = useMemo(
    () =>
      filterExercises(exercises, { ...EMPTY_FILTER, query, muscle, location: onlyHere ? (location ?? null) : null }),
    [exercises, query, muscle, onlyHere, location],
  )

  // Trava a rolagem da página por trás enquanto o seletor está aberto.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-30 flex flex-col bg-zinc-950 pt-[env(safe-area-inset-top)]"
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-hidden">
        <div className="space-y-3 px-4 pt-4 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{title}</h2>
            <Button variant="primary" onClick={onClose}>
              {doneLabel}
            </Button>
          </div>
          <TextInput
            type="search"
            placeholder="Buscar exercício"
            aria-label="Buscar exercício"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {location && (
              <Chip selected={onlyHere} onClick={() => setOnlyHere(!onlyHere)}>
                Só {LOCATIONS[location]}
              </Chip>
            )}
            {Object.entries(MUSCLES).map(([key, label]) => (
              <Chip key={key} selected={muscle === key} onClick={() => setMuscle(muscle === key ? null : key)}>
                {label}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {visible.length === 0 ? (
            <EmptyState>Nenhum exercício encontrado.</EmptyState>
          ) : (
            <ul className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl bg-zinc-900">
              {visible.map((e) => {
                const selected = selectedIds.has(e.id)
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggle(e.id)}
                      className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-zinc-800"
                    >
                      <span className="min-w-0 flex-1">
                        <ExerciseSummary exercise={e} />
                      </span>
                      <span
                        aria-hidden
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-sm ${
                          selected ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-zinc-600'
                        }`}
                      >
                        {selected ? '✓' : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
