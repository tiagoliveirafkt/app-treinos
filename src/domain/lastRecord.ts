import type { Session, SessionExercise, SetEntry } from '../db/types.ts'

export interface ExerciseRecord {
  session: Session
  sessionExercise: SessionExercise
  sets: SetEntry[] // vivas, em ordem
}

/**
 * Último registro de um exercício: a sessão mais recente, antes da atual, em que
 * ele não foi pulado e tem pelo menos uma série.
 */
export function pickLastRecord(
  candidates: ExerciseRecord[],
  current: { id: string; startedAt: string },
): ExerciseRecord | null {
  const valid = candidates
    .map((c) => ({ ...c, sets: c.sets.filter((s) => s.deletedAt === null).sort((a, b) => a.order - b.order) }))
    .filter(
      (c) =>
        c.session.deletedAt === null &&
        c.sessionExercise.deletedAt === null &&
        !c.sessionExercise.skipped &&
        c.session.id !== current.id &&
        c.session.startedAt < current.startedAt &&
        c.sets.length > 0,
    )
    .sort((a, b) => b.session.startedAt.localeCompare(a.session.startedAt))
  return valid[0] ?? null
}
