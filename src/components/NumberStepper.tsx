import { formatDecimal, parseDecimal } from '../domain/numbers.ts'

/** Campo numérico grande com − e + dos lados, para usar com uma mão. */
export function NumberStepper({
  label,
  value,
  onChange,
  step,
  min = 0,
  decimal = false,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  step: number
  min?: number
  decimal?: boolean
  placeholder?: string
}) {
  const bump = (direction: 1 | -1) => {
    const current = parseDecimal(value) ?? (direction > 0 ? min - step : min)
    onChange(formatDecimal(Math.max(min, Math.round((current + direction * step) * 100) / 100)))
  }
  const button =
    'flex size-14 shrink-0 items-center justify-center rounded-2xl bg-zinc-800 text-2xl font-semibold text-zinc-200 active:bg-zinc-700'

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Diminuir ${label}`} className={button} onClick={() => bump(-1)}>
          −
        </button>
        <input
          aria-label={label}
          inputMode={decimal ? 'decimal' : 'numeric'}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="h-14 w-full min-w-0 rounded-2xl border border-zinc-700 bg-zinc-950 text-center text-2xl font-semibold tabular-nums text-zinc-50 placeholder:text-base placeholder:font-normal placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
        />
        <button type="button" aria-label={`Aumentar ${label}`} className={button} onClick={() => bump(1)}>
          +
        </button>
      </div>
    </div>
  )
}
