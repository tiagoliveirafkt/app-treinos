import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ExerciseSummary } from '../components/ExerciseSummary.tsx'
import { LibraryTabs } from '../components/LibraryTabs.tsx'
import { Chip, EmptyState, Select, TextInput, Toggle } from '../components/ui.tsx'
import { EQUIPMENT, LOCATIONS, MUSCLES } from '../db/catalog.ts'
import { useExercises } from '../db/exercises.ts'
import type { Location } from '../db/types.ts'
import { filterExercises, isFilterActive, type ExerciseFilter } from '../domain/exerciseFilter.ts'

/** Os filtros ficam na URL para sobreviver à ida e volta de um exercício. */
function useFilterParams(): [ExerciseFilter, (patch: Partial<ExerciseFilter>) => void, () => void] {
  const [params, setParams] = useSearchParams()
  const filter: ExerciseFilter = {
    query: params.get('q') ?? '',
    muscle: params.get('grupo'),
    location: (params.get('local') as Location | null) ?? null,
    equipment: params.get('equip'),
    showArchived: params.get('arquivados') === '1',
  }
  const update = (patch: Partial<ExerciseFilter>) => {
    const next = { ...filter, ...patch }
    const p = new URLSearchParams()
    if (next.query) p.set('q', next.query)
    if (next.muscle) p.set('grupo', next.muscle)
    if (next.location) p.set('local', next.location)
    if (next.equipment) p.set('equip', next.equipment)
    if (next.showArchived) p.set('arquivados', '1')
    setParams(p, { replace: true })
  }
  const clear = () => setParams(filter.query ? { q: filter.query } : {}, { replace: true })
  return [filter, update, clear]
}

export function BibliotecaScreen() {
  const exercises = useExercises()
  const [filter, update, clear] = useFilterParams()
  const visible = useMemo(() => filterExercises(exercises ?? [], filter), [exercises, filter])

  return (
    <>
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Biblioteca</h1>
        <Link
          to="/biblioteca/exercicios/novo"
          className="flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 font-semibold text-white active:bg-emerald-700"
        >
          + Novo
        </Link>
      </header>
      <LibraryTabs />

      <div className="space-y-3">
        <TextInput
          type="search"
          placeholder="Buscar exercício"
          aria-label="Buscar exercício"
          value={filter.query}
          onChange={(e) => update({ query: e.target.value })}
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(Object.entries(LOCATIONS) as [Location, string][]).map(([key, label]) => (
            <Chip
              key={key}
              selected={filter.location === key}
              onClick={() => update({ location: filter.location === key ? null : key })}
            >
              {label}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            ariaLabel="Grupo muscular"
            value={filter.muscle}
            onChange={(muscle) => update({ muscle })}
            options={MUSCLES}
            placeholder="Todos os grupos"
          />
          <Select
            ariaLabel="Equipamento"
            value={filter.equipment}
            onChange={(equipment) => update({ equipment })}
            options={EQUIPMENT}
            placeholder="Todo equipamento"
          />
        </div>
        <Toggle
          checked={filter.showArchived}
          onChange={(showArchived) => update({ showArchived })}
          label="Mostrar arquivados"
        />
      </div>

      <div className="mt-4 mb-2 flex items-center justify-between text-sm text-zinc-500">
        <span>
          {exercises === undefined
            ? 'Carregando…'
            : `${visible.length} ${visible.length === 1 ? 'exercício' : 'exercícios'}`}
        </span>
        {isFilterActive(filter) && (
          <button type="button" onClick={clear} className="min-h-10 px-2 font-medium text-emerald-400">
            Limpar filtros
          </button>
        )}
      </div>

      {exercises !== undefined && visible.length === 0 ? (
        <EmptyState>Nenhum exercício encontrado.</EmptyState>
      ) : (
        <ul className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl bg-zinc-900">
          {visible.map((e) => (
            <li key={e.id}>
              <Link
                to={`/biblioteca/exercicios/${e.id}`}
                className="flex min-h-16 items-center gap-3 px-4 py-2.5 active:bg-zinc-800"
              >
                <ExerciseSummary exercise={e} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
