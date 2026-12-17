import type { WorkoutTemplate } from '../db/types.ts'

/**
 * A rotação é uma lista ordenada de "slots". Cada slot tem uma ou mais fichas;
 * fichas com o mesmo `rotationGroup` (Perna A e Perna B) dividem um slot e se
 * alternam. No banco, isso vira `rotationOrder` (o mesmo número para o slot todo).
 */
export type Slots = string[][]

type TemplateLike = Pick<WorkoutTemplate, 'id' | 'name' | 'rotationOrder' | 'rotationGroup' | 'deletedAt'>

/** Grupo em forma canônica: sem espaços nas pontas, minúsculo, vazio vira null. */
export function normalizeGroup(group: string | null | undefined): string | null {
  const g = group?.trim().toLowerCase()
  return g ? g : null
}

export function buildSlots(templates: TemplateLike[]): Slots {
  const inRotation = templates
    .filter((t) => t.deletedAt === null && t.rotationOrder !== null)
    .sort((a, b) => a.rotationOrder! - b.rotationOrder! || a.name.localeCompare(b.name, 'pt-BR'))
  const slots: Slots = []
  let lastOrder: number | null = null
  for (const t of inRotation) {
    if (t.rotationOrder === lastOrder) slots[slots.length - 1].push(t.id)
    else slots.push([t.id])
    lastOrder = t.rotationOrder
  }
  return slots
}

/** Posições contíguas a partir de 1. Fichas fora da rotação não aparecem no mapa. */
export function slotsToOrders(slots: Slots): Map<string, number> {
  const orders = new Map<string, number>()
  slots.forEach((slot, i) => slot.forEach((id) => orders.set(id, i + 1)))
  return orders
}

export function removeFromSlots(slots: Slots, id: string): Slots {
  return slots.map((s) => s.filter((x) => x !== id)).filter((s) => s.length > 0)
}

/**
 * Coloca (ou mantém) uma ficha na rotação com o grupo informado.
 * - Se outra ficha da rotação tem o mesmo grupo, entra no slot dela.
 * - Se já estava sozinha num slot, fica onde está.
 * - Caso contrário, vai para o fim da rotação.
 * `groupOf` deve devolver o grupo atual das outras fichas.
 */
export function joinRotation(
  slots: Slots,
  id: string,
  group: string | null,
  groupOf: (id: string) => string | null,
): Slots {
  const current = slots.findIndex((s) => s.includes(id))
  const target = group
    ? slots.findIndex((s) => s.some((o) => o !== id && groupOf(o) === group))
    : -1

  if (target !== -1) {
    if (target === current) return slots
    const anchor = slots[target].find((o) => o !== id)!
    const next = removeFromSlots(slots, id)
    return next.map((s) => (s.includes(anchor) ? [...s, id] : s))
  }
  if (current !== -1 && slots[current].length === 1) return slots
  return [...removeFromSlots(slots, id), [id]]
}

export function moveSlot(slots: Slots, index: number, direction: -1 | 1): Slots {
  const to = index + direction
  if (index < 0 || index >= slots.length || to < 0 || to >= slots.length) return slots
  const next = [...slots]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

type SessionLike = { templateId: string | null; startedAt: string; deletedAt: string | null }

/**
 * Próximo treino: o slot seguinte ao da última sessão feita de uma ficha da rotação.
 * Dentro de um slot com várias fichas (Perna A e B), vem a seguinte à última feita.
 * Treinos livres e fichas fora da rotação não mexem na rotação.
 */
export function nextTemplateId(templates: TemplateLike[], sessions: SessionLike[]): string | null {
  const slots = buildSlots(templates)
  if (slots.length === 0) return null
  const done = sessions
    .filter((s) => s.deletedAt === null && s.templateId !== null)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const slotOf = (id: string) => slots.findIndex((s) => s.includes(id))
  const last = done.find((s) => slotOf(s.templateId!) !== -1)
  const nextSlot = slots[last ? (slotOf(last.templateId!) + 1) % slots.length : 0]
  if (nextSlot.length === 1) return nextSlot[0]
  const lastInSlot = done.find((s) => nextSlot.includes(s.templateId!))
  if (!lastInSlot) return nextSlot[0]
  return nextSlot[(nextSlot.indexOf(lastInSlot.templateId!) + 1) % nextSlot.length]
}
