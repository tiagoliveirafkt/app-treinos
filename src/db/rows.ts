import type { Row } from './types.ts'

/**
 * UUID v4 gerado no aparelho. `crypto.randomUUID` só existe em contexto seguro
 * (HTTPS ou localhost); o fallback cobre testes pela rede local em HTTP.
 */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export const nowIso = () => new Date().toISOString()

export function newRow<T extends object>(data: T, now = nowIso()): T & Row {
  return { ...data, id: newId(), createdAt: now, updatedAt: now, deletedAt: null }
}

export const isAlive = (row: { deletedAt: string | null }) => row.deletedAt === null
