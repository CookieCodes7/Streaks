import { Link } from 'react-router-dom'
import { ChevronRight, Flame } from 'lucide-react'
import type { Activity, Completion } from '@/types'
import { streakFor } from '@/services/streakFor'
import { useAppStore } from '@/store/useAppStore'
import { describeSchedule } from './describeSchedule'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { CATEGORY_TONE, categoryTone } from './categoryTone'

/** Habit row card. Category colour is carried by a thin rule and the icon tile. */
export function HabitCard({ activity, completions }: { activity: Activity; completions: Completion[] }) {
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)
  const { current, longest } = streakFor(activity, completions, sessions, freezes, firstDay)
  const tone = categoryTone(activity.category)
  const style = CATEGORY_TONE[tone]

  return (
    <Link to={`/habits/${activity.id}`} className="block no-underline">
      <Card interactive className="relative flex items-center gap-4 overflow-hidden p-4 sm:p-5">
        <span aria-hidden className={`absolute inset-y-4 left-0 w-[3px] rounded-r-full ${style.rule}`} />
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-lg ring-1 ring-inset ${style.tile}`} aria-hidden>
          {activity.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-[15px] font-semibold">{activity.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            <span className={style.text}>{activity.category}</span> · {describeSchedule(activity.schedule)}
            {activity.archivedAt && ' · Archived'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <GlowBadge tone={current > 0 ? 'orange' : 'cyan'}>
            <Flame size={11} className={current > 0 ? 'animate-flame' : ''} aria-hidden />
            <span className="tabular-nums">{current}</span>
          </GlowBadge>
          <span className="text-[11px] tabular-nums text-muted">best {longest}</span>
        </div>
        <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden />
      </Card>
    </Link>
  )
}
