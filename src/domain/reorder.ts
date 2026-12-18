/** Cópia da lista com o item de `from` movido para a posição `to`. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const result = [...list]
  if (from < 0 || from >= list.length) return result
  const [item] = result.splice(from, 1)
  result.splice(Math.max(0, Math.min(to, result.length)), 0, item)
  return result
}

/**
 * Posição onde o item arrastado cai: ele passa a ocupar o lugar de cada vizinho
 * cujo centro o centro dele já cruzou. `centers` são os centros originais (sem arrastar).
 */
export function dropIndex(centers: readonly number[], from: number, draggedCenter: number): number {
  let to = from
  for (let i = from + 1; i < centers.length; i++) if (draggedCenter > centers[i]) to = i
  for (let i = from - 1; i >= 0; i--) if (draggedCenter < centers[i]) to = i
  return to
}

/** Deslocamento de um item que não está sendo arrastado, para abrir espaço para o que está. */
export function shiftFor(index: number, from: number, to: number, size: number): number {
  if (from < to && index > from && index <= to) return -size
  if (to < from && index >= to && index < from) return size
  return 0
}
