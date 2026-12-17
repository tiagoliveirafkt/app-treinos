import { newRow } from './rows.ts'
import type { SessionBlock, SessionExercise, SessionExerciseData } from './types.ts'

/** Ordem dos blocos na sessão: habilidade, treino, finalizador de core. */
export const BLOCK_RANK: Record<SessionBlock, number> = { skill: 0, main: 1, core_finisher: 2 }

/** Todo o finalizador de core forma um único biset/triset. */
export const CORE_SUPERSET = 1

export function newSessionExercise(
  sessionId: string,
  exerciseId: string,
  order: number,
  now: string,
  extra: Partial<Pick<SessionExerciseData, 'block' | 'suggested'>> = {},
): SessionExercise {
  const block = extra.block ?? 'main'
  return newRow<SessionExerciseData>(
    {
      sessionId,
      exerciseId,
      order,
      skipped: false,
      block,
      supersetGroup: block === 'core_finisher' ? CORE_SUPERSET : null,
      suggested: extra.suggested ?? false,
      effort: null,
      increaseNext: false,
      note: null,
      machineSetting: null,
    },
    now,
  )
}

/** Ordem de exibição: por bloco e, dentro dele, por `order`. */
export function sortSessionItems<T extends Pick<SessionExercise, 'block' | 'order'>>(items: T[]): T[] {
  return [...items].sort((a, b) => BLOCK_RANK[a.block] - BLOCK_RANK[b.block] || a.order - b.order)
}
