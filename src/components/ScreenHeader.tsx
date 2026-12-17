import type { ReactNode } from 'react'

export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
    </header>
  )
}

/** Bloco reservado para o que chega numa fase seguinte. */
export function Placeholder({ phase, children }: { phase: number; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-700 p-5 text-zinc-400">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Fase {phase}</p>
      <p className="mt-2">{children}</p>
    </section>
  )
}
