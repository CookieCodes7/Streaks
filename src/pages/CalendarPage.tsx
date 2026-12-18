import { useState } from 'react'
import { Card } from '@/components/common/Card'
import { CalendarView } from '@/features/calendar/CalendarView'
import { DayDetail } from '@/features/calendar/DayDetail'
import { todayKey } from '@/utils/dates'
import type { DateKey } from '@/types'

/** Calendar: a translucent month container beside a glass day-detail panel. */
export default function CalendarPage() {
  const [selected, setSelected] = useState<DateKey>(todayKey())
  return (
    <>
      <header className="mb-8">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Timeline</p>
        <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Calendar</h1>
        <p className="mt-2 text-sm text-muted">Tap a day to review or correct it.</p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card variant="crystal" className="p-5 sm:p-6"><CalendarView selected={selected} onSelect={setSelected} /></Card>
        <DayDetail date={selected} />
      </div>
    </>
  )
}
