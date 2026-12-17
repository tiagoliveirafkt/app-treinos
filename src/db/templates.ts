import { useLiveQuery } from 'dexie-react-hooks'
import {
  buildSlots,
  joinRotation,
  moveSlot,
  normalizeGroup,
  removeFromSlots,
  slotsToOrders,
  type Slots,
} from '../domain/rotation.ts'
import { db } from './db.ts'
import { isAlive, newRow, nowIso } from './rows.ts'
import type { TemplateExercise, WorkoutTemplate } from './types.ts'

// ---------- Fichas ----------

export async function createTemplate(name: string): Promise<string> {
  const row = newRow({ name: name.trim(), rotationOrder: null, rotationGroup: null, coreFocus: [], coreAvoidDemands: [] })
  await db.templates.add(row)
  return row.id
}

/** Foco do core do dia e exigências a evitar no finalizador. */
export async function updateTemplateCore(
  id: string,
  changes: Partial<Pick<WorkoutTemplate, 'coreFocus' | 'coreAvoidDemands'>>,
): Promise<void> {
  await db.templates.update(id, { ...changes, updatedAt: nowIso() })
}

export async function renameTemplate(id: string, name: string): Promise<void> {
  const trimmed = name.trim()
  if (!trimmed) return
  await db.templates.update(id, { name: trimmed, updatedAt: nowIso() })
}

/** Exclusão lógica da ficha e dos seus exercícios; a rotação se reorganiza. */
export async function deleteTemplate(id: string): Promise<void> {
  await db.transaction('rw', db.templates, db.templateExercises, async () => {
    const now = nowIso()
    await db.templates.update(id, { deletedAt: now, updatedAt: now })
    await db.templateExercises
      .where('templateId')
      .equals(id)
      .modify({ deletedAt: now, updatedAt: now })
    await rewriteRotation((slots) => removeFromSlots(slots, id))
  })
}

/** Coloca a ficha na rotação (ou tira dela) e define o grupo de alternância. */
export async function setTemplateRotation(
  id: string,
  inRotation: boolean,
  group: string | null,
): Promise<void> {
  const normalized = normalizeGroup(group)
  await db.transaction('rw', db.templates, async () => {
    const templates = await aliveTemplates()
    const groupOf = (tid: string) => templates.find((t) => t.id === tid)?.rotationGroup ?? null
    await rewriteRotation(
      (slots) => (inRotation ? joinRotation(slots, id, normalized, groupOf) : removeFromSlots(slots, id)),
      new Map([[id, normalized]]),
    )
  })
}

export async function moveRotationSlot(index: number, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.templates, () =>
    rewriteRotation((slots) => moveSlot(slots, index, direction)),
  )
}

/** Aplica uma transformação nos slots e grava só as fichas que mudaram. */
async function rewriteRotation(
  transform: (slots: Slots) => Slots,
  groupChanges = new Map<string, string | null>(),
): Promise<void> {
  const templates = await aliveTemplates()
  const orders = slotsToOrders(transform(buildSlots(templates)))
  const now = nowIso()
  for (const t of templates) {
    const rotationOrder = orders.get(t.id) ?? null
    const rotationGroup = groupChanges.has(t.id) ? groupChanges.get(t.id)! : t.rotationGroup
    if (rotationOrder !== t.rotationOrder || rotationGroup !== t.rotationGroup) {
      await db.templates.update(t.id, { rotationOrder, rotationGroup, updatedAt: now })
    }
  }
}

async function aliveTemplates(): Promise<WorkoutTemplate[]> {
  return db.templates.filter(isAlive).toArray()
}

// ---------- Exercícios da ficha ----------

export async function addExerciseToTemplate(
  templateId: string,
  exerciseId: string,
  plannedSets = 3,
): Promise<string> {
  return db.transaction('rw', db.templateExercises, async () => {
    const items = await templateItems(templateId)
    const row = newRow({ templateId, exerciseId, order: items.length, plannedSets })
    await db.templateExercises.add(row)
    return row.id
  })
}

export async function removeTemplateExercise(itemId: string): Promise<void> {
  await db.transaction('rw', db.templateExercises, async () => {
    const item = await db.templateExercises.get(itemId)
    if (!item) return
    const now = nowIso()
    await db.templateExercises.update(itemId, { deletedAt: now, updatedAt: now })
    await renumber((await templateItems(item.templateId)).filter((i) => i.id !== itemId))
  })
}

export async function moveTemplateExercise(itemId: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.templateExercises, async () => {
    const item = await db.templateExercises.get(itemId)
    if (!item) return
    const items = await templateItems(item.templateId)
    const from = items.findIndex((i) => i.id === itemId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= items.length) return
    ;[items[from], items[to]] = [items[to], items[from]]
    await renumber(items)
  })
}

export async function setPlannedSets(itemId: string, plannedSets: number): Promise<void> {
  const value = Math.min(10, Math.max(1, Math.round(plannedSets)))
  await db.templateExercises.update(itemId, { plannedSets: value, updatedAt: nowIso() })
}

/** Itens vivos da ficha, na ordem. */
export async function templateItems(templateId: string): Promise<TemplateExercise[]> {
  const items = await db.templateExercises.where('templateId').equals(templateId).filter(isAlive).toArray()
  return items.sort((a, b) => a.order - b.order)
}

/** Grava `order` = 0..n-1, tocando só as linhas que mudaram. */
async function renumber(items: TemplateExercise[]): Promise<void> {
  const now = nowIso()
  for (const [i, item] of items.entries()) {
    if (item.order !== i) await db.templateExercises.update(item.id, { order: i, updatedAt: now })
  }
}

// ---------- Leitura reativa ----------

export function useTemplates() {
  return useLiveQuery(() => aliveTemplates())
}

export function useTemplate(id: string | undefined) {
  return useLiveQuery(async () => {
    if (!id) return null
    const t = await db.templates.get(id)
    return t && isAlive(t) ? t : null
  }, [id])
}

export function useTemplateItems(templateId: string | undefined) {
  return useLiveQuery(
    () => (templateId ? templateItems(templateId) : Promise.resolve([])),
    [templateId],
  )
}

/** Quantidade de exercícios por ficha, para a lista de fichas. */
export function useTemplateItemCounts() {
  return useLiveQuery(async () => {
    const counts = new Map<string, number>()
    await db.templateExercises.filter(isAlive).each((i) => {
      counts.set(i.templateId, (counts.get(i.templateId) ?? 0) + 1)
    })
    return counts
  })
}
