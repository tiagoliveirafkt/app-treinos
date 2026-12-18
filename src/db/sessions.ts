import { useLiveQuery } from 'dexie-react-hooks'
import { pickLastRecord, type ExerciseRecord } from '../domain/lastRecord.ts'
import { moveItem } from '../domain/reorder.ts'
import type { SetValues } from '../domain/sets.ts'
import { db } from './db.ts'
import { isAlive, newRow, nowIso } from './rows.ts'
import { templateItems } from './templates.ts'
import { addCoreSuggestion } from './core.ts'
import { newSessionExercise, sortSessionItems } from './sessionRows.ts'
import type { Location, Session, SessionBlock, SessionExercise, SetEntry } from './types.ts'

// ---------- Sessão ----------

/** Começa um treino a partir da ficha, copiando o nome e a lista de exercícios, e sugere o core do dia. */
export async function startSessionFromTemplate(templateId: string, location: Location = 'gym'): Promise<string> {
  const id = await db.transaction('rw', [db.sessions, db.sessionExercises, db.templates, db.templateExercises], async () => {
    const template = await db.templates.get(templateId)
    if (!template || !isAlive(template)) throw new Error('Ficha não encontrada')
    const items = await templateItems(templateId)
    const now = nowIso()
    const session = newRow(
      { templateId, name: template.name, startedAt: now, finishedAt: null, location, note: null },
      now,
    )
    await db.sessions.add(session)
    await db.sessionExercises.bulkAdd(items.map((it, i) => newSessionExercise(session.id, it.exerciseId, i, now)))
    return session.id
  })
  await addCoreSuggestion(id)
  return id
}

/** Treino sem ficha, para fora da academia. Também recebe o core do dia. */
export async function startFreeSession(name: string, location: Location): Promise<string> {
  const now = nowIso()
  const session = newRow(
    { templateId: null, name: name.trim() || 'Treino livre', startedAt: now, finishedAt: null, location, note: null },
    now,
  )
  await db.sessions.add(session)
  await addCoreSuggestion(session.id)
  return session.id
}

export async function finishSession(id: string, note: string | null): Promise<void> {
  const now = nowIso()
  await db.sessions.update(id, { finishedAt: now, note: note?.trim() || null, updatedAt: now })
}

/** Nota geral do treino (também depois de finalizado). */
export async function updateSessionNote(id: string, note: string): Promise<void> {
  await db.sessions.update(id, { note: note.trim() || null, updatedAt: nowIso() })
}

/** Descarta o treino inteiro (exclusão lógica da sessão, exercícios e séries). */
export async function discardSession(id: string): Promise<void> {
  await db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    const now = nowIso()
    const del = { deletedAt: now, updatedAt: now }
    const items = await db.sessionExercises.where('sessionId').equals(id).toArray()
    for (const it of items) await db.sets.where('sessionExerciseId').equals(it.id).modify(del)
    await db.sessionExercises.where('sessionId').equals(id).modify(del)
    await db.sessions.update(id, del)
  })
}

// ---------- Exercícios da sessão ----------

async function sessionItems(sessionId: string): Promise<SessionExercise[]> {
  return sortSessionItems(await db.sessionExercises.where('sessionId').equals(sessionId).filter(isAlive).toArray())
}

async function setsOf(sessionExerciseId: string): Promise<SetEntry[]> {
  const sets = await db.sets.where('sessionExerciseId').equals(sessionExerciseId).filter(isAlive).toArray()
  return sets.sort((a, b) => a.order - b.order)
}

async function renumber<T extends { id: string; order: number }>(
  table: typeof db.sessionExercises | typeof db.sets,
  rows: T[],
): Promise<void> {
  const now = nowIso()
  for (const [i, row] of rows.entries()) {
    if (row.order !== i) await table.update(row.id, { order: i, updatedAt: now })
  }
}

export async function addExerciseToSession(
  sessionId: string,
  exerciseId: string,
  block: SessionBlock = 'main',
): Promise<string> {
  return db.transaction('rw', db.sessionExercises, async () => {
    const items = await sessionItems(sessionId)
    const row = newSessionExercise(sessionId, exerciseId, items.length, nowIso(), { block })
    await db.sessionExercises.add(row)
    return row.id
  })
}

/** Só remove exercícios sem séries; com séries, o certo é pular. Retorna se removeu. */
export async function removeSessionExercise(id: string): Promise<boolean> {
  return db.transaction('rw', [db.sessionExercises, db.sets], async () => {
    const item = await db.sessionExercises.get(id)
    if (!item || (await setsOf(id)).length > 0) return false
    const now = nowIso()
    await db.sessionExercises.update(id, { deletedAt: now, updatedAt: now })
    await renumber(db.sessionExercises, (await sessionItems(item.sessionId)).filter((i) => i.id !== id))
    return true
  })
}

/** Leva o exercício para a posição `toIndex` dentro do próprio bloco (arrastar não atravessa blocos). */
export async function reorderSessionExercise(id: string, toIndex: number): Promise<void> {
  await db.transaction('rw', db.sessionExercises, async () => {
    const item = await db.sessionExercises.get(id)
    if (!item) return
    const items = await sessionItems(item.sessionId)
    const block = items.filter((i) => i.block === item.block)
    const reordered = moveItem(
      block,
      block.findIndex((i) => i.id === id),
      toIndex,
    )
    let k = 0
    await renumber(
      db.sessionExercises,
      items.map((i) => (i.block === item.block ? reordered[k++] : i)),
    )
  })
}

/** Troca o exercício (ex.: aparelho ocupado). Só antes de registrar séries. Retorna se trocou. */
export async function replaceSessionExercise(id: string, exerciseId: string): Promise<boolean> {
  return db.transaction('rw', [db.sessionExercises, db.sets], async () => {
    if ((await setsOf(id)).length > 0) return false
    await db.sessionExercises.update(id, { exerciseId, machineSetting: null, updatedAt: nowIso() })
    return true
  })
}

export async function updateSessionExercise(
  id: string,
  changes: Partial<Pick<SessionExercise, 'skipped' | 'effort' | 'increaseNext' | 'note' | 'machineSetting'>>,
): Promise<void> {
  await db.sessionExercises.update(id, { ...changes, updatedAt: nowIso() })
}

// ---------- Séries ----------

/**
 * Salva a série na hora, com o horário exato e o descanso cronometrado antes dela (se houve).
 * Registrar uma série desfaz o "pulado".
 */
export async function logSet(
  sessionExerciseId: string,
  values: SetValues,
  isWarmup: boolean,
  restSec: number | null = null,
): Promise<string> {
  return db.transaction('rw', [db.sets, db.sessionExercises], async () => {
    const now = nowIso()
    const existing = await setsOf(sessionExerciseId)
    const row = newRow({ ...values, sessionExerciseId, order: existing.length, isWarmup, restSec, loggedAt: now }, now)
    await db.sets.add(row)
    const item = await db.sessionExercises.get(sessionExerciseId)
    if (item?.skipped) await db.sessionExercises.update(sessionExerciseId, { skipped: false, updatedAt: now })
    return row.id
  })
}

/** Corrige uma série; `loggedAt` não muda (é o horário em que ela foi feita). */
export async function updateSet(id: string, values: SetValues, isWarmup: boolean): Promise<void> {
  await db.sets.update(id, { ...values, isWarmup, updatedAt: nowIso() })
}

export async function deleteSet(id: string): Promise<void> {
  await db.transaction('rw', db.sets, async () => {
    const set = await db.sets.get(id)
    if (!set) return
    const now = nowIso()
    await db.sets.update(id, { deletedAt: now, updatedAt: now })
    await renumber(db.sets, (await setsOf(set.sessionExerciseId)).filter((s) => s.id !== id))
  })
}

// ---------- Leitura reativa ----------

export function useSessions() {
  return useLiveQuery(() => db.sessions.filter(isAlive).toArray())
}

/** O treino em andamento (sem `finishedAt`), ou null. */
export function useActiveSession() {
  return useLiveQuery(async () => {
    const open = await db.sessions.filter((s) => isAlive(s) && s.finishedAt === null).toArray()
    return open.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null
  })
}

export interface SessionDetail {
  session: Session
  items: SessionExercise[]
  setsByItem: Map<string, SetEntry[]>
}

/** Sessão com exercícios e séries; null se não existe ou foi excluída. */
export function useSessionDetail(sessionId: string | undefined) {
  return useLiveQuery(async (): Promise<SessionDetail | null> => {
    if (!sessionId) return null
    const session = await db.sessions.get(sessionId)
    if (!session || !isAlive(session)) return null
    const items = await sessionItems(sessionId)
    const setsByItem = new Map<string, SetEntry[]>()
    for (const it of items) setsByItem.set(it.id, await setsOf(it.id))
    return { session, items, setsByItem }
  }, [sessionId])
}

/** Último registro do exercício antes da sessão atual. */
export function useLastRecord(exerciseId: string | undefined, current: Pick<Session, 'id' | 'startedAt'> | undefined) {
  return useLiveQuery(async () => {
    if (!exerciseId || !current) return null
    const items = await db.sessionExercises.where('exerciseId').equals(exerciseId).toArray()
    const candidates: ExerciseRecord[] = []
    for (const sessionExercise of items) {
      const session = await db.sessions.get(sessionExercise.sessionId)
      if (session) candidates.push({ session, sessionExercise, sets: await setsOf(sessionExercise.id) })
    }
    return pickLastRecord(candidates, current)
  }, [exerciseId, current?.id, current?.startedAt])
}
