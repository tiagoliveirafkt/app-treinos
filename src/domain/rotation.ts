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
