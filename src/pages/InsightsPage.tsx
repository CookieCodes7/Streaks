import { useState } from 'react'
import { BarChart3, Flame, Clock, Trophy, CalendarDays, Target } from 'lucide-react'
import { format } from 'date-fns'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { SectionHeader } from '@/components/common/SectionHeader'
import { StatCard } from '@/components/common/StatCard'
import { GlowBadge } from '@/components/common/GlowBadge'
import { cn } from '@/lib/cn'
import { useInsights } from '@/features/insights/useAnalytics'
import { Heatmap } from '@/features/insights/Heatmap'
import { CompletionTrend, WeekdayChart, FocusTrend, CategoryBars, ConsistencyBars } from '@/features/insights/Charts'
import { formatClock } from '@/features/focus/FocusRing'
import { useAppStore } from '@/store/useAppStore'
import { streakFor } from '@/services/streakFor'
import { fromDateKey } from '@/utils/dates'
import type { Range } from '@/services/analytics'

const RANGES: Array<[Range, string]> = [['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']]

function Panel({ title, kicker, children, empty, span }: {
  title: string
  kicker?: string
  children: React.ReactNode
  empty?: boolean
  span?: string
}) {
  return (
    <Card variant="standard" className={cn('p-5 sm:p-6', span)}>
      <div className="mb-5">
        {kicker && <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{kicker}</p>}
        <h2 className="font-display text-base font-semibold tracking-tight">{title}</h2>
      </div>
      {empty ? (
        <p className="py-14 text-center text-sm text-muted">Not enough data in this range yet. Keep going and this fills in.</p>
      ) : children}
    </Card>
  )
}

/** Insights: an editorial grid. Hero metrics, a large trend, then supporting panels of varied weight. */
export default function InsightsPage() {
  const [range, setRange] = useState<Range>('month')
  const data = useInsights(range)
  const { overview: o, focus, leaderboard, days } = data
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)

  const streaks = activities.filter((a) => !a.archivedAt).map((a) => streakFor(a, completions, sessions, freezes, firstDay))
  const bestStreak = streaks.reduce((m, r) => Math.max(m, r.current), 0)
  const longest = streaks.reduce((m, r) => Math.max(m, r.longest), 0)
  const noDays = days.every((d) => d.required === 0)

  if (activities.length === 0) {
    return (
      <>
        <header className="mb-8">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Analysis</p>
          <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Insights</h1>
        </header>
        <Card variant="crystal">
          <EmptyState icon={<BarChart3 size={20} aria-hidden />} title="No data yet" description="Create a habit or timed task and complete it. Your charts, heatmap and streaks will appear here." />
        </Card>
      </>
    )
  }

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
            {format(fromDateKey(data.from), 'd MMM yyyy')} – {format(fromDateKey(data.to), 'd MMM yyyy')}
          </p>
          <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Insights</h1>
        </div>
        <div className="glass inline-flex gap-1 rounded-[16px] p-1" role="group" aria-label="Time range">
          {RANGES.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={range === k}
              onClick={() => setRange(k)}
              className={cn(
                'h-8 rounded-[11px] px-3 text-sm font-medium transition-all',
                range === k ? 'bg-white/[0.12] text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]' : 'text-muted hover:text-text',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Hero metrics */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="emerald" icon={<Target size={13} />} label="Completion" value={`${o.completionRate}%`} hint={`${o.completedTotal} of ${o.requiredTotal}`} />
        <StatCard tone="orange" icon={<Flame size={13} />} label="Active streaks" value={String(bestStreak)} hint={`Longest ever ${longest}`} />
        <StatCard tone="cyan" icon={<Clock size={13} />} label="Focus time" value={formatClock(o.focusSeconds)} hint={`${focus.sessions} sessions`} />
        <StatCard tone="blue" icon={<CalendarDays size={13} />} label="Active days" value={String(o.activeDays)} hint={`Avg ${o.averageDailyPercent}% / day`} />
      </div>

      {(o.bestDay || o.bestHabit) && (
        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          <Card variant="crystal" className="flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#ffb86b]/12 text-[#ffb86b] ring-1 ring-inset ring-[#ffb86b]/25"><Trophy size={18} /></span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Most productive day</p>
              <p className="font-display mt-0.5 truncate text-base font-semibold">
                {o.bestDay ? format(fromDateKey(o.bestDay.date), 'EEEE d MMM') : '—'}
                {o.bestDay && <GlowBadge tone="orange" className="ml-2 align-middle">{o.bestDay.percent}%</GlowBadge>}
              </p>
            </div>
          </Card>
          <Card variant="crystal" className="flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#52e6a3]/12 text-[#52e6a3] ring-1 ring-inset ring-[#52e6a3]/25"><Target size={18} /></span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Best performing habit</p>
              <p className="font-display mt-0.5 truncate text-base font-semibold">
                {o.bestHabit?.name ?? '—'}
                {o.bestHabit && <GlowBadge tone="emerald" className="ml-2 align-middle">{o.bestHabit.rate}%</GlowBadge>}
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* Editorial trend row: one wide hero chart, one narrow companion */}
      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel kicker="Trend" title="Daily completion" empty={noDays}>
          <CompletionTrend days={days} />
        </Panel>
        <Panel kicker="Rhythm" title="Average by weekday" empty={noDays}>
          <WeekdayChart days={days} />
        </Panel>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Panel kicker="Focus" title="Focus hours per day" empty={focus.sessions === 0}>
          <FocusTrend days={days} />
        </Panel>
        <Panel kicker="Focus" title="Focus time by category" empty={focus.byCategory.length === 0}>
          <CategoryBars rows={focus.byCategory} />
        </Panel>
      </div>

      <Card variant="standard" className="mb-6 p-5 sm:p-6">
        <SectionHeader kicker="Leaderboard" title="Habit consistency" />
        {leaderboard.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No habits yet.</p>
        ) : (
          <>
            <ConsistencyBars rows={leaderboard.map((r) => ({ name: r.name, rate: r.rate }))} />
            <ol className="mt-5 divide-y divide-white/[0.06]">
              {leaderboard.map((r, i) => (
                <li key={r.id} className="grid grid-cols-[28px_1fr_auto] items-center gap-3 py-3 text-sm">
                  <span className={cn('font-display text-xs font-semibold tabular-nums', i === 0 ? 'text-[#ffb86b]' : 'text-muted')}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 truncate">{r.icon} <span className="font-medium">{r.name}</span></span>
                  <span className="flex items-center gap-2 text-right text-xs tabular-nums text-muted">
                    <GlowBadge tone="orange"><Flame size={11} />{r.current}</GlowBadge>
                    <span className="hidden sm:inline">{r.longest} best · {r.rate}% · {r.completedDays} days</span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </Card>

      <Card variant="standard" className="p-5 sm:p-6">
        <SectionHeader kicker="Year" title="Activity" />
        <Heatmap />
      </Card>
    </>
  )
}
