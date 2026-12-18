import { useLiveQuery } from 'dexie-react-hooks'
import { bodyweightLookup, sessionVolume } from '../metrics/base.ts'
import type { ExerciseRecords } from '../metrics/records.ts'
import { recordsBefore } from '../metrics/session.ts'
import type { BodyweightAt, ItemBundle, SessionBundle } from '../metrics/types.ts'
import { db } from './db.ts'
import { isAlive } from './rows.ts'
import { sortSessionItems } from './sessionRows.ts'
import type { Exercise, Session, SessionExercise, SetEntry, TemplateExercise, WorkoutTemplate } from './types.ts'

/**
 * Leitura do banco para os indicadores: monta sessões completas (`SessionBundle`)
 * só com linhas vivas. Nenhum indicador é salvo; as telas calculam com `metrics/`.
 */

/** Junta sessões, exercícios da sessão, séries e exercícios em pacotes, do mais antigo ao mais novo. */
export function assembleBundles(
  sessions: Session[],
  items: SessionExercise[],
  sets: SetEntry[],
  exercises: Map<string, Exercise>,
): SessionBundle[] {
  const setsByItem = new Map<string, SetEntry[]>()
  for (const s of sets) {
    if (!isAlive(s)) continue
    setsByItem.set(s.sessionExerciseId, [...(setsByItem.get(s.sessionExerciseId) ?? []), s])
  }
  const itemsBySession = new Map<string, SessionExercise[]>()
  for (const it of items) {
    if (!isAlive(it)) continue
    itemsBySession.set(it.sessionId, [...(itemsBySession.get(it.sessionId) ?? []), it])
  }
  return sessions
    .filter(isAlive)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((session) => ({
      session,
      items: sortSessionItems(itemsBySession.get(session.id) ?? []).flatMap((item): ItemBundle[] => {
        const exercise = exercises.get(item.exerciseId)
        if (!exercise) return []
        const itemSets = (setsByItem.get(item.id) ?? []).sort((a, b) => a.order - b.order)
        return [{ item, exercise, sets: itemSets }]
      }),
    }))
}

/** A sessão aberta na tela (`useSessionDetail`) no formato dos indicadores. */
export function bundleFromDetail(
  detail: { session: Session; items: SessionExercise[]; setsByItem: Map<string, SetEntry[]> },
  exercises: Map<string, Exercise>,
): SessionBundle {
  return {
    session: detail.session,
    items: detail.items.flatMap((item): ItemBundle[] => {
      const exercise = exercises.get(item.exerciseId)
      return exercise ? [{ item, exercise, sets: detail.setsByItem.get(item.id) ?? [] }] : []
    }),
  }
}

async function loadBodyweight(): Promise<BodyweightAt> {
  return bodyweightLookup(await db.bodyMeasurements.toArray())
}

// ---------- Histórico completo (Histórico, Evolução, resumo da sessão) ----------

export interface History {
  bundles: SessionBundle[]
  exercises: Map<string, Exercise>
  templates: WorkoutTemplate[]
  templateItems: Map<string, TemplateExercise[]>
  bodyweightAt: BodyweightAt
}

export async function loadHistory(): Promise<History> {
  const [sessions, items, sets, exerciseRows, templates, templateRows, bodyweightAt] = await Promise.all([
    db.sessions.toArray(),
    db.sessionExercises.toArray(),
    db.sets.toArray(),
    db.exercises.toArray(),
    db.templates.filter(isAlive).toArray(),
    db.templateExercises.filter(isAlive).toArray(),
    loadBodyweight(),
  ])
  const exercises = new Map(exerciseRows.map((e) => [e.id, e]))
  const templateItems = new Map<string, TemplateExercise[]>()
  for (const t of templateRows) templateItems.set(t.templateId, [...(templateItems.get(t.templateId) ?? []), t])
  return { bundles: assembleBundles(sessions, items, sets, exercises), exercises, templates, templateItems, bodyweightAt }
}

/** Todo o histórico, reativo (undefined enquanto carrega). */
export function useHistory() {
  return useLiveQuery(loadHistory)
}

// ---------- Consultas pequenas para as telas do treino ----------

async function bundlesFor(sessions: Session[], onlyExerciseId?: string): Promise<SessionBundle[]> {
  const ids = sessions.map((s) => s.id)
  const items = (await db.sessionExercises.where('sessionId').anyOf(ids).toArray()).filter(
    (it) => !onlyExerciseId || it.exerciseId === onlyExerciseId,
  )
  const sets = await db.sets.where('sessionExerciseId').anyOf(items.map((i) => i.id)).toArray()
  const exercises = new Map((await db.exercises.bulkGet([...new Set(items.map((i) => i.exerciseId))])).flatMap((e) => (e ? [[e.id, e] as const] : [])))
  return assembleBundles(sessions, items, sets, exercises)
}

/** Recordes do exercício em todas as sessões anteriores à atual (para o aviso de recorde). */
export async function exerciseRecordsBefore(
  exerciseId: string,
  current: Pick<Session, 'id' | 'startedAt'>,
): Promise<ExerciseRecords> {
  const items = await db.sessionExercises.where('exerciseId').equals(exerciseId).filter(isAlive).toArray()
  const sessions = (await db.sessions.bulkGet([...new Set(items.map((i) => i.sessionId))])).filter(
    (s): s is Session => !!s && isAlive(s) && s.id !== current.id && s.startedAt < current.startedAt,
  )
  return recordsBefore(await bundlesFor(sessions, exerciseId), exerciseId, await loadBodyweight())
}

export function useExerciseRecords(exerciseId: string | undefined, current: Pick<Session, 'id' | 'startedAt'> | undefined) {
  return useLiveQuery(
    async () => (exerciseId && current ? exerciseRecordsBefore(exerciseId, current) : null),
    [exerciseId, current?.id, current?.startedAt],
  )
}

/** Volume da última sessão da mesma ficha (com séries), para o progresso ao vivo; null se não há. */
export async function previousTemplateVolume(current: Pick<Session, 'id' | 'startedAt' | 'templateId'>): Promise<number | null> {
  if (!current.templateId) return null
  const candidates = (await db.sessions.where('templateId').equals(current.templateId).toArray())
    .filter((s) => isAlive(s) && s.id !== current.id && s.startedAt < current.startedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const bodyweightAt = await loadBodyweight()
  for (const s of candidates) {
    const [bundle] = await bundlesFor([s])
    const volume = bundle ? sessionVolume(bundle, bodyweightAt(s.startedAt)) : 0
    if (volume > 0) return volume
  }
  return null
}

export function usePreviousTemplateVolume(current: Pick<Session, 'id' | 'startedAt' | 'templateId'> | undefined) {
  return useLiveQuery(
    async () => (current ? previousTemplateVolume(current) : null),
    [current?.id, current?.startedAt, current?.templateId],
  )
}

/** Peso corporal na data (para os cálculos na tela do treino). */
export function useBodyweightAt() {
  return useLiveQuery(loadBodyweight)
}
