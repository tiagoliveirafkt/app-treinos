import type { Exercise, Session, SessionExercise, SetEntry } from '../db/types.ts'

/**
 * Entrada dos indicadores: uma sessão com seus exercícios e séries, já montada a
 * partir do banco (só linhas vivas). Os indicadores nunca são salvos: tudo sai daqui.
 */
export interface ItemBundle {
  item: SessionExercise
  exercise: Exercise
  /** Séries vivas, em ordem. */
  sets: SetEntry[]
}

export interface SessionBundle {
  session: Session
  /** Exercícios vivos, na ordem da sessão (bloco e depois `order`). */
  items: ItemBundle[]
}

/** Peso corporal a usar numa data (ISO), ou null se nunca foi medido. */
export type BodyweightAt = (iso: string) => number | null
