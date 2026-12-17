import { useLiveQuery } from 'dexie-react-hooks'
import { rankCoreCandidates, suggestCore, type CoreHistoryEntry, type CoreSuggestionInput } from '../domain/coreSuggestion.ts'
import { CORE_MUSCLE } from './catalog.ts'
import { db } from './db.ts'
import { isAlive, nowIso } from './rows.ts'
import { CORE_SUPERSET, newSessionExercise, sortSessionItems } from './sessionRows.ts'
import { getCoreRules } from './settings.ts'
import type { Exercise, Session, SessionBlock } from './types.ts'

const isCoreBlock = (b: SessionBlock) => b === 'skill' || b === 'core_finisher'

/** Core feito (não pulado, com séries) em sessões anteriores à atual, e qual foi a anterior. */
async function coreHistory(
  session: Session,
  coreIds: string[],
): Promise<{ history: CoreHistoryEntry[]; previousSessionId: string | null }> {
  const before = (await db.sessions.filter((s) => isAlive(s) && s.startedAt < session.startedAt).toArray()).sort(
    (a, b) => b.startedAt.localeCompare(a.startedAt),
  )
  const dateOf = new Map(before.map((s) => [s.id, s.startedAt]))
  const history: CoreHistoryEntry[] = []
  if (coreIds.length) {
    const items = await db.sessionExercises.where('exerciseId').anyOf(coreIds).toArray()
    for (const it of items) {
      const date = dateOf.get(it.sessionId)
      if (!date || !isAlive(it) || it.skipped) continue
      const sets = await db.sets.where('sessionExerciseId').equals(it.id).filter(isAlive).count()
      if (sets > 0) history.push({ exerciseId: it.exerciseId, sessionId: it.sessionId, date })
    }
  }
  return { history, previousSessionId: before[0]?.id ?? null }
}

async function suggestionInput(session: Session): Promise<CoreSuggestionInput> {
  const exercises = await db.exercises.filter((e) => isAlive(e) && e.primaryMuscle === CORE_MUSCLE).toArray()
  const template = session.templateId ? await db.templates.get(session.templateId) : null
  const { history, previousSessionId } = await coreHistory(session, exercises.map((e) => e.id))
  return {
    exercises,
    template: template && isAlive(template) ? template : null,
    location: session.location,
    history,
    previousSessionId,
    now: new Date(session.startedAt),
    rules: await getCoreRules(),
  }
}

async function aliveItems(sessionId: string) {
  return sortSessionItems(await db.sessionExercises.where('sessionId').equals(sessionId).filter(isAlive).toArray())
}

/**
 * Acrescenta o core do dia à sessão (habilidade no início, biset/triset no fim),
 * marcado como sugerido. Não faz nada se a sessão já tem core. Retorna quantos entraram.
 */
export async function addCoreSuggestion(sessionId: string): Promise<number> {
  const session = await db.sessions.get(sessionId)
  if (!session || !isAlive(session)) return 0
  const items = await aliveItems(sessionId)
  if (items.some((i) => isCoreBlock(i.block))) return 0
  const picks = suggestCore(await suggestionInput(session))
  const now = nowIso()
  let order = items.length
  await db.sessionExercises.bulkAdd(
    picks.map((p) => newSessionExercise(sessionId, p.exercise.id, order++, now, { block: p.block, suggested: true })),
  )
  return picks.length
}

/** Troca um exercício de core (ainda sem séries) pela próxima sugestão do mesmo bloco. */
export async function swapCoreSuggestion(itemId: string): Promise<boolean> {
  const item = await db.sessionExercises.get(itemId)
  if (!item || !isCoreBlock(item.block)) return false
  if ((await db.sets.where('sessionExerciseId').equals(itemId).filter(isAlive).count()) > 0) return false
  const session = (await db.sessions.get(item.sessionId))!
  const inSession = new Set((await aliveItems(session.id)).map((i) => i.exerciseId))
  const { ranked } = rankCoreCandidates(await suggestionInput(session))
  const next = ranked.find((c) => c.block === item.block && !inSession.has(c.exercise.id))
  if (!next) return false
  await db.sessionExercises.update(itemId, { exerciseId: next.exercise.id, suggested: true, machineSetting: null, updatedAt: nowIso() })
  return true
}

/** Adiciona um exercício ao core: habilidade vai para o início, o resto para o finalizador. */
export async function addCoreExercise(sessionId: string, exercise: Exercise): Promise<string> {
  const items = await aliveItems(sessionId)
  const row = newSessionExercise(sessionId, exercise.id, items.length, nowIso(), {
    block: exercise.isSkill ? 'skill' : 'core_finisher',
  })
  await db.sessionExercises.add(row)
  return row.id
}

/** Move um exercício para outro bloco (vai para o fim do bloco). */
export async function moveToBlock(itemId: string, block: SessionBlock): Promise<void> {
  const item = await db.sessionExercises.get(itemId)
  if (!item || item.block === block) return
  const items = await aliveItems(item.sessionId)
  await db.sessionExercises.update(itemId, {
    block,
    order: Math.max(-1, ...items.map((i) => i.order)) + 1,
    supersetGroup: block === 'core_finisher' ? CORE_SUPERSET : null,
    updatedAt: nowIso(),
  })
}

/** Data da última vez (antes desta sessão) de cada exercício de core. */
export function useCoreLastDone(session: Session | undefined) {
  return useLiveQuery(async () => {
    if (!session) return new Map<string, string>()
    const coreIds = (await db.exercises.filter((e) => e.primaryMuscle === CORE_MUSCLE).toArray()).map((e) => e.id)
    const { history } = await coreHistory(session, coreIds)
    const last = new Map<string, string>()
    for (const h of history) if (!last.has(h.exerciseId) || h.date > last.get(h.exerciseId)!) last.set(h.exerciseId, h.date)
    return last
  }, [session?.id, session?.startedAt])
}
