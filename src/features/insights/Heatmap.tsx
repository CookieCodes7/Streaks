import { useMemo, useState } from 'react'
import { addDays, format, startOfWeek, startOfYear, endOfYear, getMonth, getYear, isSameDay, eachDayOfInterval } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { fromDateKey, toDateKey, todayKey } from '@/utils/dates'
import { heatmapLevels, dayRecords } from '@/services/analytics'
import { useAppStore } from '@/store/useAppStore'
import type { DateKey } from '@/types'
import { cn } from '@/lib/cn'

// Intensity ramp: empty surface, then emerald rising to a glowing top level.
const LEVEL_CLASS = [
  'bg-white/[0.05] ring-1 ring-inset ring-white/[0.04]',
  'bg-[#52e6a3]/20',
  'bg-[#52e6a3]/40',
  'bg-[#52e6a3]/70 shadow-[0_0_8px_-2px_rgba(82,230,163,0.6)]',
  'bg-[#52e6a3] shadow-[0_0_12px_-2px_rgba(82,230,163,0.85)]',
]

export function Heatmap() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const [year, setYear] = useState(getYear(new Date()))
  const [hover, setHover] = useState<DateKey | null>(null)

  const { weeks, monthLabels, levels, earliestYear } = useMemo(() => {
    const start = startOfWeek(startOfYear(new Date(year, 0, 1)), { weekStartsOn: 0 })
    const end = endOfYear(new Date(year, 0, 1))
    const days = eachDayOfInterval({ start, end: addDays(end, 6 - end.getDay()) })
    const from = toDateKey(startOfYear(new Date(year, 0, 1)))
    const to = toDateKey(end)
    const recs = dayRecords(activities, completions, sessions, from, to)
    const levels = heatmapLevels(recs)

    const weeks: Date[][] = []
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))

    const monthLabels: Array<{ week: number; label: string }> = []
    let lastMonth = -1
    weeks.forEach((w, wi) => {
      const inYear = w.find((d) => getYear(d) === year)
      if (!inYear) return
      const m = getMonth(inYear)
      if (m !== lastMonth) { monthLabels.push({ week: wi, label: format(inYear, 'MMM') }); lastMonth = m }
    })

    const earliest = [...activities.map((a) => a.startDate), ...sessions.map((s) => s.date)].sort()[0]
    const earliestYear = earliest ? Number(earliest.slice(0, 4)) : getYear(new Date())
    return { weeks, monthLabels, levels, earliestYear }
  }, [year, activities, completions, sessions])

  const today = fromDateKey(todayKey())
  const hoverInfo = hover ? levels.get(hover) : undefined

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous year" onClick={() => setYear((y) => y - 1)} disabled={year <= earliestYear}
            className="grid h-8 w-8 place-items-center rounded-[12px] text-muted transition-colors hover:text-text hover:bg-white/[0.06] disabled:opacity-30"><ChevronLeft size={16} /></button>
          <span className="min-w-14 text-center text-sm font-semibold tabular-nums">{year}</span>
          <button type="button" aria-label="Next year" onClick={() => setYear((y) => y + 1)} disabled={year >= getYear(new Date())}
            className="grid h-8 w-8 place-items-center rounded-[12px] text-muted transition-colors hover:text-text hover:bg-white/[0.06] disabled:opacity-30"><ChevronRight size={16} /></button>
        </div>
        <p className="min-h-4 truncate text-xs text-muted" aria-live="polite">
          {hoverInfo && hover
            ? `${format(fromDateKey(hover), 'EEE d MMM yyyy')} · ${hoverInfo.completed}/${hoverInfo.required} done${hoverInfo.focusSeconds ? ` · ${Math.round(hoverInfo.focusSeconds / 60)} min focus` : ''}`
            : 'Hover a day for details'}
        </p>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          <div className="relative ml-7 h-4 text-[10px] text-muted">
            {monthLabels.map((m) => (
              <span key={`${m.label}-${m.week}`} className="absolute" style={{ left: `${m.week * 14}px` }}>{m.label}</span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="flex flex-col gap-[3px] pr-1 text-[10px] text-muted w-6">
              <span className="h-[11px] leading-[11px]">Mon</span>
              <span className="h-[11px]" />
              <span className="h-[11px] leading-[11px]">Wed</span>
              <span className="h-[11px]" />
              <span className="h-[11px] leading-[11px]">Fri</span>
            </div>
            {weeks.map((w, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {w.map((d) => {
                  const key = toDateKey(d)
                  const inYear = getYear(d) === year
                  const info = levels.get(key)
                  const isToday = isSameDay(d, today)
                  const future = d > today
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`${format(d, 'd MMM yyyy')}${info ? `, ${info.completed} of ${info.required} done` : ''}`}
                      onMouseEnter={() => setHover(key)}
                      onFocus={() => setHover(key)}
                      onMouseLeave={() => setHover(null)}
                      disabled={!inYear || future}
                      className={cn(
                        'h-[11px] w-[11px] rounded-[4px] transition-all duration-200 hover:scale-125 hover:ring-1 hover:ring-white/40',
                        !inYear || future ? 'opacity-0 pointer-events-none' : LEVEL_CLASS[info?.level ?? 0],
                        isToday && 'outline outline-1 outline-offset-2 outline-white/70',
                      )}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-1.5 text-[10px] text-muted">
        Less
        {LEVEL_CLASS.map((c, i) => <span key={i} className={cn('h-[10px] w-[10px] rounded-[3px]', c)} />)}
        More
      </div>
    </div>
  )
}

export { getMonth }
