import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { useGoBack } from '../app/useGoBack.ts'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-emerald-600 text-white active:bg-emerald-700 disabled:bg-zinc-800 disabled:text-zinc-500',
  secondary: 'bg-zinc-800 text-zinc-100 active:bg-zinc-700 disabled:text-zinc-500',
  ghost: 'text-zinc-300 active:bg-zinc-800 disabled:text-zinc-600',
  danger: 'bg-red-950 text-red-300 active:bg-red-900',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl px-4 font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** Botão quadrado só com ícone ou símbolo (setas, +, −, ×). */
export function IconButton({
  label,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-lg text-zinc-300 active:bg-zinc-800 disabled:text-zinc-700 ${className}`}
      {...props}
    />
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  )
}

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-base text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none'

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={inputClass} {...props} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} className={inputClass} {...props} />
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
}: {
  value: string | null
  onChange: (value: string | null) => void
  options: Record<string, string>
  placeholder?: string
  ariaLabel?: string
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
      className={`${inputClass} appearance-none`}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {Object.entries(options).map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  )
}

export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        selected
          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
          : 'border-zinc-700 text-zinc-300 active:bg-zinc-800'
      }`}
    >
      {children}
    </button>
  )
}

/** Escolha única entre poucas opções, em linha. */
export function Segmented<K extends string>({
  value,
  onChange,
  options,
}: {
  value: K
  onChange: (value: K) => void
  options: Record<K, string>
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-zinc-900 p-1">
      {(Object.entries(options) as [K, string][]).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-10 rounded-lg text-sm font-medium transition-colors ${
            value === key ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center gap-3 text-left"
    >
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-xs text-zinc-500">{description}</span>}
      </span>
      <span
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-600' : 'bg-zinc-700'}`}
      >
        <span
          className={`absolute top-1 size-5 rounded-full bg-white transition-all ${checked ? 'left-6' : 'left-1'}`}
        />
      </span>
    </button>
  )
}

/** Cabeçalho de tela secundária, com voltar (`to` é o destino se não houver tela anterior). */
export function BackHeader({ to, title, action }: { to: string; title: string; action?: ReactNode }) {
  const goBack = useGoBack(to)
  return (
    <header className="mb-5 flex items-center gap-2">
      <button
        type="button"
        onClick={goBack}
        aria-label="Voltar"
        className="-ml-2 flex size-11 items-center justify-center rounded-xl text-zinc-300 active:bg-zinc-800"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <h1 className="flex-1 truncate text-xl font-bold tracking-tight">{title}</h1>
      {action}
    </header>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-zinc-500">{children}</p>
}
