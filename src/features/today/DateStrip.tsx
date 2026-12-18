import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { formatLongDate, shiftDay, todayKey } from '@/utils/dates'
import type { DateKey } from '@/types'

interface Props {
  date: DateKey
  onChange: (d: DateKey) => void
}

/** Glass date pill with step controls. */
export function DateStrip({ date, onChange }: Props) {
  const isToday = date === todayKey()
  return (
    <div className="glass flex items-center justify-between gap-2 rounded-[18px] p-1.5">
      <Button variant="ghost" size="icon" aria-label="Previous day" onClick={() => onChange(shiftDay(date, -1))}>
        <ChevronLeft size={18} />
      </Button>
      <div className="min-w-0 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#52e6a3]">{isToday ? 'Today' : '\u00a0'}</p>
        <p className="font-display truncate text-sm font-semibold">{formatLongDate(date)}</p>
      </div>
      <div className="flex items-center gap-1">
        {!isToday && <Button variant="secondary" size="sm" onClick={() => onChange(todayKey())}>Today</Button>}
        <Button variant="ghost" size="icon" aria-label="Next day" onClick={() => onChange(shiftDay(date, 1))}>
          <ChevronRight size={18} />
        </Button>
      </div>
    </div>
  )
}
