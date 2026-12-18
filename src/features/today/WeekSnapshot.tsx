import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { dayRecords, overview } from '@/services/analytics'
import { rangeToDates } from '@/services/analytics'
import { todayKey, fromDateKey } from '@/utils/dates'
import { format } from 'date-fns'
import { Card } from '@/components/common/Card'
import { cn } from '@/lib/cn'

/**
 * Seven-day completion strip for the current week. Every bar is computed from
 * stored completions and sessions via dayRecords. Future days render empty.
 */
export function WeekSnapshot({ selected }: { selected: string }) {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)

  const { days, rate } = useMemo(() => {
    const [from, to] = rangeToDates('week', todayKey(), firstDay)
    const recs = dayRecords(activities, completions, sessions, from, to)
    const o = overview(recs, activities, completions, sessions, from, to)
    return { days: recs, rate: o.completionRate }
  }, [activities, completions, sessions, firstDay])

  const today = todayKey()
  const hasData = days.some((d) => d.required > 0)

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">This week</p>
          <p className="font-display mt-1 text-2xl font-semibold tabular-nums">{hasData ? `${rate}%` : '—'}</p>
        </div>
        <span className="text-xs text-muted">consistency</span>
      </div>
      <div className="mt-auto grid grid-cols-7 gap-2">
        {days.map((d) => {
          const future = d.date > today
          const isSel = d.date === selected
          return (
            <div key={d.date} className="flex flex-col items-center gap-2">
              <div className="relative flex h-20 w-full items-end overflow-hidden rounded-[12px] bg-white/[0.04] ring-1 ring-inset ring-white/[0.05]">
                <div
                  className={cn(
                    'w-full rounded-[12px] transition-all duration-700 ease-out',
                    d.percent >= 100 ? 'bg-gradient-to-t from-[#3fc98a] to-[#8ff5c8] shadow-[0_0_14px_-2px_rgba(82,230,163,0.7)]' : 'bg-gradient-to-t from-[#43d9d0]/60 to-[#52e6a3]/80',
                    (future || d.required === 0) && 'opacity-0',
                  )}
                  style={{ height: `${future ? 0 : d.percent}%` }}
                  aria-hidden
                />
              </div>
              <span className={cn('text-[10px] font-medium uppercase tracking-[0.08em]', isSel ? 'text-text' : 'text-muted')}>
                {format(fromDateKey(d.date), 'EEEEE')}
              </span>
            </div>
          )
        })}
      </div>
      {!hasData && <p className="mt-3 text-xs text-muted">Complete an activity to see your week fill in.</p>}
    </Card>
  )
}
