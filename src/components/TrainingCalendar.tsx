import { DEFAULT_MUSCLE_COLOR, MUSCLES, MUSCLE_COLORS } from '../db/catalog.ts'
import type { CalendarCell } from '../metrics/calendar.ts'

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const colorOf = (muscle: string | null) => (muscle ? (MUSCLE_COLORS[muscle] ?? DEFAULT_MUSCLE_COLOR) : DEFAULT_MUSCLE_COLOR)

/**
 * Calendário estilo GitHub desenhado à mão: uma coluna por semana (segunda a domingo),
 * um quadrado por dia, colorido pelo grupo principal treinado.
 */
export function TrainingCalendar({
  weeks,
  selected,
  onSelect,
}: {
  weeks: CalendarCell[][]
  selected: string | null
  onSelect: (cell: CalendarCell) => void
}) {
  const muscles = [...new Set(weeks.flat().flatMap((c) => (c.day?.muscle ? [c.day.muscle] : [])))]
  return (
    <div className="rounded-2xl bg-zinc-900 p-3">
      <div className="flex gap-[3px]">
        <div className="mt-[19px] flex w-3 flex-col gap-[3px] text-[10px] leading-none text-zinc-500">
          {WEEKDAYS.map((d, i) => (
            <span key={i} className="flex size-3.5 items-center">
              {i % 2 === 0 ? d : ''}
            </span>
          ))}
        </div>
        {weeks.map((week, w) => {
          const first = week[0].date
          const showMonth = w === 0 || first.getMonth() !== weeks[w - 1][0].date.getMonth()
          return (
            <div key={week[0].key} className="flex flex-col gap-[3px]">
              {/* O rótulo do mês não ocupa largura, para não alargar a coluna. */}
              <span className="relative h-4 w-3.5">
                {showMonth && (
                  <span className="absolute left-0 text-[10px] leading-4 whitespace-nowrap text-zinc-500">
                    {first.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                  </span>
                )}
              </span>
              {week.map((cell) => {
                const trained = cell.day !== null
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={!trained}
                    onClick={() => onSelect(cell)}
                    aria-label={`${cell.date.toLocaleDateString('pt-BR')}${trained ? `: ${cell.day!.sessionIds.length} treino(s)` : ''}`}
                    className={`size-3.5 rounded-[3px] ${cell.future ? 'opacity-0' : ''} ${
                      selected === cell.key ? 'ring-2 ring-white' : ''
                    }`}
                    style={{ background: trained ? colorOf(cell.day!.muscle) : '#27272a' }}
                  />
                )
              })}
            </div>
          )
        })}
      </div>
      {muscles.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-400">
          {muscles.map((m) => (
            <span key={m} className="flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm" style={{ background: colorOf(m) }} />
              {MUSCLES[m] ?? m}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
