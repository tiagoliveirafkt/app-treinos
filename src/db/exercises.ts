import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db.ts'
import { isAlive, newRow, nowIso } from './rows.ts'
import type { ExerciseData } from './types.ts'

export async function createExercise(data: ExerciseData): Promise<string> {
  const row = newRow(data)
  await db.exercises.add(row)
  return row.id
}

export async function updateExercise(id: string, changes: Partial<ExerciseData>): Promise<void> {
  await db.exercises.update(id, { ...changes, updatedAt: nowIso() })
}

/** Exercícios não são apagados: o histórico aponta para eles. Arquivar só os esconde. */
export async function setExerciseArchived(id: string, archived: boolean): Promise<void> {
  await updateExercise(id, { archived })
}

/** Todos os exercícios não excluídos (inclusive arquivados). `undefined` enquanto carrega. */
export function useExercises() {
  return useLiveQuery(() => db.exercises.filter(isAlive).toArray())
}

export function useExercise(id: string | undefined) {
  return useLiveQuery(async () => (id ? ((await db.exercises.get(id)) ?? null) : null), [id])
}
