import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts'
import { format } from 'date-fns'
import { fromDateKey } from '@/utils/dates'
import type { DayRecord } from '@/services/analytics'
import { formatClock } from '@/features/focus/FocusRing'

// Recharts tooltip + axis styling aligned with the glass system.
const AXIS = { fill: '#7d8493', fontSize: 11, fontFamily: 'Manrope, sans-serif' }
const GRID = 'rgba(255,255,255,0.06)'

/** Glass tooltip shared by every chart. */
function GlassTooltip({ active, payload, label, format: fmt }: {
  active?: boolean
  payload?: Array<{ value?: number | string }>
  label?: string
  format: (v: number) => string
}) {
  if (!active || !payload?.length) return null
  const v = Number(payload[0].value ?? 0)
  return (
    <div className="glass-frost rounded-[12px] px-3 py-2 text-xs">
      {label && <p className="mb-0.5 text-muted">{label}</p>}
      <p className="font-display text-sm font-semibold tabular-nums text-text">{fmt(v)}</p>
    </div>
  )
}

const dayLabel = (k: string) => format(fromDateKey(k), 'd MMM')

/** Smooth gradient area chart for daily completion. */
export function CompletionTrend({ days }: { days: DayRecord[] }) {
  const data = days.map((d) => ({ date: d.date, label: dayLabel(d.date), percent: d.required ? d.percent : null }))
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="completionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#52e6a3" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#52e6a3" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" width={46} />
          <Tooltip cursor={{ stroke: 'rgba(255,255,255,0.15)' }} content={<GlassTooltip format={(v) => `${v}%`} />} />
          <Area type="monotone" dataKey="percent" stroke="#52e6a3" strokeWidth={2.2} fill="url(#completionFill)" connectNulls={false} dot={false} activeDot={{ r: 4, fill: '#52e6a3', stroke: '#06120c', strokeWidth: 2 }} isAnimationActive />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Average completion by weekday, bars tinted by strength. */
export function WeekdayChart({ days }: { days: DayRecord[] }) {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const buckets = names.map(() => ({ sum: 0, n: 0 }))
  for (const d of days) {
    if (!d.required) continue
    const i = fromDateKey(d.date).getDay()
    buckets[i].sum += d.percent
    buckets[i].n += 1
  }
  const data = names.map((name, i) => ({ name, avg: buckets[i].n ? Math.round(buckets[i].sum / buckets[i].n) : 0 }))
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" width={46} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip format={(v) => `${v}% average`} />} />
          <Bar dataKey="avg" radius={[8, 8, 3, 3]} maxBarSize={36}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.avg >= 80 ? '#52e6a3' : d.avg >= 50 ? '#43d9d0' : 'rgba(139,124,255,0.55)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Focus hours per day as soft cyan columns. */
export function FocusTrend({ days }: { days: DayRecord[] }) {
  const data = days.map((d) => ({ label: dayLabel(d.date), hours: Math.round((d.focusSeconds / 3600) * 100) / 100 }))
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} unit="h" width={40} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip format={(v) => `${v} h focus`} />} />
          <Bar dataKey="hours" fill="#43d9d0" radius={[6, 6, 2, 2]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Focus time per category, horizontal bars. */
export function CategoryBars({ rows }: { rows: Array<{ category: string; seconds: number }> }) {
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="category" tick={AXIS} tickLine={false} axisLine={false} width={96} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip format={(v) => formatClock(v)} />} />
          <Bar dataKey="seconds" radius={[0, 8, 8, 0]} maxBarSize={22}>
            {rows.map((r) => <Cell key={r.category} fill="#8b7cff" />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Consistency per habit, thin bars. */
export function ConsistencyBars({ rows }: { rows: Array<{ name: string; rate: number }> }) {
  return (
    <div style={{ height: Math.max(130, rows.length * 38) }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={112} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<GlassTooltip format={(v) => `${v}% consistent`} />} />
          <Bar dataKey="rate" fill="#52e6a3" radius={[0, 8, 8, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

