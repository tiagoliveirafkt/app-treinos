const DAY_MS = 24 * 60 * 60 * 1000

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** Dias de calendário (no fuso do aparelho) entre a data ISO e agora. */
export function daysSince(iso: string, now = new Date()): number {
  return Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY_MS)
}

export function formatDaysAgo(days: number): string {
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}

/** "35 min", "1 h 05 min". */
export function formatElapsed(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Dia de calendário no fuso do aparelho, "2026-12-18" (serve de chave e ordena como texto). */
export function dayKey(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Mês de calendário no fuso do aparelho, "2026-12". */
export const monthKey = (d: Date | string) => dayKey(d).slice(0, 7)

export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
}

/** Segunda-feira 00:00 da semana da data (a semana do app vai de segunda a domingo). */
export function startOfWeek(d: Date): Date {
  const offset = (d.getDay() + 6) % 7
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset)
}

/** "18 dez", "18 dez 2025" se for de outro ano. */
export function formatShortDate(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const text = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ')
  return d.getFullYear() === now.getFullYear() ? text : `${text} ${d.getFullYear()}`
}

/** "qui, 18 dez". */
export function formatWeekdayDate(iso: string, now = new Date()): string {
  const weekday = new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${weekday}, ${formatShortDate(iso, now)}`
}
