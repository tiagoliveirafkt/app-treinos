import type { ReactNode } from 'react'
import { formatChange } from '../domain/numbers.ts'
import { INTENSITY_LABELS, type IntensityLevel } from '../metrics/session.ts'

/** Número em destaque com rótulo, para grades de estatísticas. */
export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-zinc-900 px-4 py-3">
      <p className="text-xs font-medium text-zinc-400">{label}</p>
      <p className="mt-0.5 text-xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  )
}

const INTENSITY_STYLES: Record<IntensityLevel, string> = {
  light: 'bg-sky-500/15 text-sky-300',
  normal: 'bg-zinc-700/60 text-zinc-200',
  intense: 'bg-amber-500/15 text-amber-300',
}

export function IntensityBadge({ level }: { level: IntensityLevel }) {
  return (
    <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${INTENSITY_STYLES[level]}`}>
      {INTENSITY_LABELS[level]}
    </span>
  )
}

/** Variação colorida: verde se subiu, vermelho se caiu. */
export function ChangeText({ change, className = '' }: { change: number | null; className?: string }) {
  if (change === null) return <span className={`text-zinc-500 ${className}`}>—</span>
  const tone = Math.round(change * 100) > 0 ? 'text-emerald-400' : Math.round(change * 100) < 0 ? 'text-red-400' : 'text-zinc-400'
  return <span className={`tabular-nums ${tone} ${className}`}>{formatChange(change)}</span>
}

/** Linha com barra horizontal proporcional a `value / max`. */
export function BarRow({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate text-zinc-300">{label}</span>
        <span className="shrink-0 tabular-nums text-zinc-400">{text}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${max > 0 ? Math.max(2, (value / max) * 100) : 0}%` }} />
      </div>
    </div>
  )
}

/** Bloco com título de seção nas telas de indicadores. */
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">{title}</h2>
        {aside && <span className="text-xs text-zinc-500">{aside}</span>}
      </div>
      {children}
    </section>
  )
}
