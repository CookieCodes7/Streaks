import { useMemo } from 'react'
import { Repeat, CheckCircle2, Clock, Flame, Crown, CalendarDays, Trophy, Star, Target, TrendingUp } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { useAppStore } from '@/store/useAppStore'
import { streakFor } from '@/services/streakFor'
import { focusSecondsOf } from '@/services/timer'
import { isDoneForActivity } from '@/services/analytics'
import { formatClock } from '@/features/focus/FocusRing'
import { buildRecords, consistencySummary } from './records'
import { todayKey } from '@/utils/dates'
import { cn } from '@/lib/cn'
import type { Tone } from '@/components/common/StatCard'

const TONE_TEXT: Record<Tone, string> = {
  emerald: 'text-[#52e6a3]', violet: 'text-[#a79cff]', cyan: 'text-[#43d9d0]', blue: 'text-[#56b9ff]', orange: 'text-[#ffb86b]',
}
const TONE_BG: Record<Tone, string> = {
  emerald: 'bg-[#52e6a3]/12 ring-[#52e6a3]/25', violet: 'bg-[#8b7cff]/12 ring-[#8b7cff]/25',
  cyan: 'bg-[#43d9d0]/12 ring-[#43d9d0]/25', blue: 'bg-[#56b9ff]/12 ring-[#56b9ff]/25', orange: 'bg-[#ffb86b]/12 ring-[#ffb86b]/25',
}

/** Six distinct statistic tiles. Each has its own icon, accent and a figure computed from stored data. */
export function StatGrid() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)
  const today = todayKey()

  const active = activities.filter((a) => !a.archivedAt)
  const totalCompletions = active.reduce((n, a) => n + completions.filter((c) => c.activityId === a.id && c.date <= today && isDoneForActivity(a, c, sessions, c.date)).length, 0)
  const streaks = active.map((a) => streakFor(a, completions, sessions, freezes, firstDay))
  const best = streaks.reduce((m, r) => Math.max(m, r.current), 0)
  const longest = streaks.reduce((m, r) => Math.max(m, r.longest), 0)
  const daysActive = new Set([...completions.map((c) => c.date), ...sessions.filter((x) => x.status === 'completed').map((x) => x.date)]).size
  const focusSeconds = focusSecondsOf(sessions)

  const items: Array<{ icon: typeof Repeat; label: string; value: string; hint: string; tone: Tone }> = [
    { icon: Repeat, label: 'Activities', value: String(active.length), hint: 'Active habits and tasks', tone: 'blue' },
    { icon: CheckCircle2, label: 'Completions', value: String(totalCompletions), hint: 'Lifetime', tone: 'emerald' },
    { icon: Clock, label: 'Focus hours', value: (focusSeconds / 3600).toFixed(1), hint: formatClock(focusSeconds) + ' total', tone: 'cyan' },
    { icon: Flame, label: 'Best streak now', value: String(best), hint: best === 1 ? 'day' : 'days', tone: 'orange' },
    { icon: Crown, label: 'Longest streak', value: String(longest), hint: 'Personal best', tone: 'violet' },
    { icon: CalendarDays, label: 'Days active', value: String(daysActive), hint: 'Days with any activity', tone: 'emerald' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {items.map(({ icon: Icon, label, value, hint, tone }) => (
        <Card key={label} interactive className="relative overflow-hidden p-4 sm:p-5">
          <span aria-hidden className={cn('pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-70', TONE_BG[tone].split(' ')[0])} />
          <span className={cn('relative grid h-9 w-9 place-items-center rounded-[12px] ring-1 ring-inset', TONE_BG[tone], TONE_TEXT[tone])}>
            <Icon size={16} aria-hidden />
          </span>
          <p className="font-display relative mt-4 text-[28px] font-semibold leading-none tabular-nums sm:text-[32px]">{value}</p>
          <p className="relative mt-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{label}</p>
          <p className="relative mt-0.5 truncate text-[11px] text-muted/80">{hint}</p>
        </Card>
      ))}
    </div>
  )
}

/** Productivity journey: overall, 7-day and 30-day completion as meters. */
export function ProductivityOverview() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const c = useMemo(() => consistencySummary(activities, completions, sessions), [activities, completions, sessions])
  const focus = focusSecondsOf(sessions)
  const streaks = activities.filter((a) => !a.archivedAt).length

  if (!c.hasData && !c.hasFocus) {
    return (
      <Card variant="standard">
        <EmptyState icon={<TrendingUp size={20} aria-hidden />} title="Your journey starts here" description="Complete an activity or finish a focus session. Your overall, weekly and monthly consistency will appear here." />
      </Card>
    )
  }

  const meters: Array<{ label: string; value: number; hint: string; tone: Tone }> = [
    { label: 'Overall completion', value: c.overall, hint: 'Across your full history', tone: 'emerald' },
    { label: 'Last 7 days', value: c.weekly, hint: 'Rolling week', tone: 'cyan' },
    { label: 'Last 30 days', value: c.monthly, hint: 'Rolling month', tone: 'violet' },
  ]

  return (
    <Card variant="crystal" className="p-6 sm:p-7">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Focus accumulated</p>
            <p className="font-display mt-2 text-[44px] font-semibold leading-none tabular-nums text-[#43d9d0]">{(focus / 3600).toFixed(1)}<span className="ml-1 text-xl text-muted">h</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlowBadge tone="orange"><Flame size={11} aria-hidden />{streaks} tracked</GlowBadge>
            <GlowBadge tone="cyan"><Target size={11} aria-hidden />{c.overall}% overall</GlowBadge>
          </div>
        </div>
        <ul className="space-y-5">
          {meters.map((m) => (
            <li key={m.label}>
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{m.label}</span>
                <span className={cn('font-display text-lg font-semibold tabular-nums', TONE_TEXT[m.tone])}>{c.hasData ? `${m.value}%` : '—'}</span>
              </div>
              <div className="progress-track h-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.hasData ? m.value : 0} aria-label={m.label}>
                <div className="progress-fill transition-[width] duration-[900ms] ease-out" style={{ width: `${c.hasData ? m.value : 0}%` }} />
              </div>
              <p className="mt-1.5 text-[11px] text-muted">{m.hint}</p>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

/** Personal records. Only records computable from stored data are shown. */
export function RecordsPanel() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)
  const records = useMemo(() => buildRecords(activities, completions, sessions, freezes, firstDay), [activities, completions, sessions, freezes, firstDay])

  if (records.length === 0) {
    return (
      <Card variant="standard">
        <EmptyState icon={<Star size={20} aria-hidden />} title="No records yet" description="Records appear automatically: your longest streak, longest focus session, most completed habit and best week." />
      </Card>
    )
  }

  const icons = { orange: Flame, emerald: CheckCircle2, cyan: Clock, violet: Trophy, blue: TrendingUp } as const
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {records.map((r) => {
        const Icon = icons[r.tone]
        return (
          <li key={r.id}>
            <Card interactive className="flex h-full items-center gap-4 p-5">
              <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ring-1 ring-inset', TONE_BG[r.tone], TONE_TEXT[r.tone])}>
                <Icon size={18} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">{r.label}</p>
                <p className="font-display mt-0.5 text-xl font-semibold tabular-nums">{r.value}</p>
                <p className="mt-0.5 truncate text-xs text-muted">{r.detail}</p>
              </div>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}

