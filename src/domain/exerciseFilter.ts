import type { Exercise, Location } from '../db/types.ts'

export interface ExerciseFilter {
  query: string
  muscle: string | null // casa com o grupo principal ou um secundário
  location: Location | null
  equipment: string | null
  showArchived: boolean
}

export const EMPTY_FILTER: ExerciseFilter = {
  query: '',
  muscle: null,
  location: null,
  equipment: null,
  showArchived: false,
}

/** Minúsculas e sem acentos, para "rosca" achar "Rosca" e "triceps" achar "Tríceps". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filterExercises(exercises: Exercise[], filter: ExerciseFilter): Exercise[] {
  const words = foldText(filter.query).split(/\s+/).filter(Boolean)
  return exercises
    .filter((e) => {
      if (e.deletedAt !== null) return false
      if (e.archived && !filter.showArchived) return false
      if (filter.muscle && e.primaryMuscle !== filter.muscle && !e.secondaryMuscles.includes(filter.muscle))
        return false
      if (filter.location && !e.locations.includes(filter.location)) return false
      if (filter.equipment && e.equipment !== filter.equipment) return false
      if (words.length) {
        const name = foldText(e.name)
        if (!words.every((w) => name.includes(w))) return false
      }
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export function isFilterActive(filter: ExerciseFilter): boolean {
  return Boolean(filter.muscle || filter.location || filter.equipment || filter.showArchived)
}
