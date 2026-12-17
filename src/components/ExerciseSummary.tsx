import { CORE_CATEGORIES, LOCATIONS, MEASURE_TYPES, equipmentLabel, muscleLabel } from '../db/catalog.ts'
import type { Exercise } from '../db/types.ts'

/** Nome e uma linha de detalhes do exercício, usado nas listas. */
export function ExerciseSummary({ exercise }: { exercise: Exercise }) {
  const details = [
    exercise.coreCategory ? CORE_CATEGORIES[exercise.coreCategory] : muscleLabel(exercise.primaryMuscle),
    equipmentLabel(exercise.equipment),
    exercise.measureType !== 'load_reps' ? MEASURE_TYPES[exercise.measureType] : null,
    exercise.locations.map((l) => LOCATIONS[l]).join(', '),
  ].filter(Boolean)

  return (
    <span className="block min-w-0">
      <span className="flex items-center gap-2">
        <span className="truncate font-medium">{exercise.name}</span>
        {exercise.isSkill && (
          <span className="shrink-0 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[11px] font-medium text-sky-300">
            habilidade
          </span>
        )}
        {exercise.archived && (
          <span className="shrink-0 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-400">
            arquivado
          </span>
        )}
      </span>
      <span className="block truncate text-sm text-zinc-500">{details.join(' · ')}</span>
    </span>
  )
}
