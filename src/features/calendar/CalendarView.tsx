import { useMemo, useState } from 'react'
import { addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, format, isSameMonth, isSameDay } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { classifyDay, type DayState } from '@/services/dayStatus'
import { fromDateKey, toDateKey, todayKey } from '@/utils/dates'
import type { DateKey } from '@/types'
import { cn } from '@/lib/cn'

// Glass-tinted day states. Completion reads at a glance; missed stays quiet, not alarming.
const STATE_STYLE: Record<DayState, string> = {
  completed: 'bg-gradient-to-br from-[#6ff0b6] to-[#3fc98a] text-[#06120c] shadow-[0_0_16px_-4px_rgba(82,230,163,0.7),inset_0_1px_0_rgba(255,255,255,0.5)]',
  partial: 'bg-[#52e6a3]/25 text-[#c9f7e0] ring-1 ring-inset ring-[#52e6a3]/35',
  missed: 'bg-[#f0616d]/14 text-[#ffb1b7] ring-1 ring-inset ring-[#f0616d]/20',
  frozen: 'bg-[#56b9ff]/14 text-[#a9dcff] ring-1 ring-inset ring-[#56b9ff]/25',
  pending: 'bg-white/[0.04] text-text ring-1 ring-inset ring-[#52e6a3]/50',
  unscheduled: 'bg-white/[0.02] text-muted/50',
  future: 'bg-transparent text-muted/25',
}
const LEGEND: Array<[DayState, string]> = [
  ['completed', 'Completed'], ['partial', 'Partial'], ['missed', 'Missed'], ['frozen', 'Frozen'], ['unscheduled', 'Unscheduled'], ['future', 'Future'],
]

export function CalendarView({ selected, onSelect }: { selected: DateKey; onSelect: (d: DateKey) => void }) {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const [cursor, setCursor] = useState(() => startOfMonth(fromDateKey(selected)))
  const today = todayKey()

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [cursor])

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button type="button" aria-label="Previous month" onClick={() => setCursor((c) => subMonths(c, 1))}
          className="grid h-9 w-9 place-items-center rounded-[12px] text-muted transition-colors hover:text-text hover:bg-white/[0.06]"><ChevronLeft size={18} /></button>
        <h2 className="text-sm font-semibold">{format(cursor, 'MMMM yyyy')}</h2>
        <button type="button" aria-label="Next month" onClick={() => setCursor((c) => addMonths(c, 1))}
          className="grid h-9 w-9 place-items-center rounded-[12px] text-muted transition-colors hover:text-text hover:bg-white/[0.06]"><ChevronRight size={18} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[11px] text-muted">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const key = toDateKey(d)
          const info = classifyDay(key, activities, completions, sessions, freezes)
          const inMonth = isSameMonth(d, cursor)
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-label={`${format(d, 'd MMMM')}: ${info.state}${info.required ? `, ${info.completed} of ${info.required}` : ''}`}
              aria-pressed={selected === key}
              className={cn(
                'aspect-square rounded-[12px] text-sm tabular-nums grid place-items-center transition-all duration-200 hover:scale-[1.06]',
                STATE_STYLE[info.state],
                !inMonth && 'opacity-30',
                selected === key && 'outline outline-2 outline-offset-2 outline-[#8b7cff]',
                key === today && 'font-semibold',
              )}
            >
              {format(d, 'd')}
            </button>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted">
        {LEGEND.map(([state, label]) => (
          <li key={state} className="flex items-center gap-1.5">
            <span className={cn('h-3 w-3 rounded-[4px]', STATE_STYLE[state].split(' ').find((c) => c.startsWith('bg-')) ?? 'bg-white/10')} aria-hidden />
            {label}
          </li>
        ))}
      </ul>
      <span className="sr-only">{isSameDay(fromDateKey(selected), new Date()) ? 'Today selected' : ''}</span>
    </div>
  )
}
