import { Bar, CartesianGrid, ComposedChart, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { formatShortDate } from '../domain/dates.ts'
import { formatNumber } from '../domain/numbers.ts'

/** Cores do tema escuro (zinc) e de destaque (emerald) para os gráficos. */
const AXIS = { fill: '#71717a', fontSize: 11 }
const GRID = '#27272a'
const LINE = '#3f3f46'
const ACCENT = '#10b981'
const TOOLTIP = {
  contentStyle: { background: '#18181b', border: `1px solid ${LINE}`, borderRadius: 12, fontSize: 13 },
  labelStyle: { color: '#a1a1aa' },
  itemStyle: { color: '#f4f4f5' },
}

/** Linha de evolução por sessão (1RM, volume, maior tempo…). */
export function TrendChart({
  title,
  data,
  format = (v) => formatNumber(v),
}: {
  title: string
  data: { date: string; value: number }[]
  format?: (v: number) => string
}) {
  return (
    <figure className="rounded-2xl bg-zinc-900 px-1 pt-3 pb-1">
      <figcaption className="px-3 text-xs font-medium text-zinc-400">{title}</figcaption>
      <LineChart responsive style={{ width: '100%', height: 170 }} data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d: string) => formatShortDate(d)} tick={AXIS} stroke={LINE} minTickGap={28} />
        <YAxis width={46} tick={AXIS} stroke={LINE} tickFormatter={(v: number) => format(v)} domain={['auto', 'auto']} />
        <Tooltip
          {...TOOLTIP}
          labelFormatter={(d) => formatShortDate(String(d))}
          formatter={(v) => [format(Number(v)), title]}
        />
        <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} dot={{ r: 3, fill: ACCENT }} isAnimationActive={false} />
      </LineChart>
    </figure>
  )
}

/** Sessões por semana (barras) com a média móvel de 4 semanas (linha). */
export function WeeklyFrequencyChart({ data }: { data: { weekStart: string; count: number; average: number }[] }) {
  return (
    <figure className="rounded-2xl bg-zinc-900 px-1 pt-3 pb-1">
      <figcaption className="flex gap-3 px-3 text-xs text-zinc-400">
        <span>
          <span className="mr-1 inline-block size-2 rounded-sm bg-emerald-500" />
          treinos na semana
        </span>
        <span>
          <span className="mr-1 inline-block h-0.5 w-3 bg-amber-400 align-middle" />
          média de 4 semanas
        </span>
      </figcaption>
      <ComposedChart responsive style={{ width: '100%', height: 170 }} data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="weekStart" tickFormatter={(d: string) => formatShortDate(d + 'T12:00:00')} tick={AXIS} stroke={LINE} minTickGap={28} />
        <YAxis width={28} tick={AXIS} stroke={LINE} allowDecimals={false} />
        <Tooltip
          {...TOOLTIP}
          cursor={{ fill: '#ffffff10' }}
          labelFormatter={(d) => `Semana de ${formatShortDate(String(d) + 'T12:00:00')}`}
          formatter={(v, key) => [formatNumber(Number(v)), key === 'count' ? 'treinos' : 'média']}
        />
        <Bar dataKey="count" fill={ACCENT} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Line type="monotone" dataKey="average" stroke="#fbbf24" strokeWidth={2} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </figure>
  )
}
