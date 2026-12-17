import { useState } from 'react'
import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'

const ROTATION = ['Peito e tríceps', 'Ombro', 'Costas e bíceps', 'Perna A / B']

function formatToday() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
}

export function HojeScreen() {
  const [today] = useState(formatToday)

  return (
    <>
      <ScreenHeader title="Hoje" subtitle={today} />
      <div className="space-y-4">
        <Placeholder phase={3}>
          Próximo treino sugerido pela rotação, dias desde o último treino de cada ficha e atalho
          para treino livre.
        </Placeholder>
        <section className="rounded-2xl bg-zinc-900 p-5">
          <h2 className="text-sm font-semibold text-zinc-400">Rotação</h2>
          <ol className="mt-3 space-y-2">
            {ROTATION.map((name, i) => (
              <li key={name} className="flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-300">
                  {i + 1}
                </span>
                {name}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}
