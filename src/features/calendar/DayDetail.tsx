import { format } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { dayDetail, classifyDay } from '@/services/dayStatus'
import { timedProgress } from '@/services/timedTasks'
import { formatClock } from '@/features/focus/FocusRing'
import { fromDateKey, todayKey } from '@/utils/dates'
import { isFutureDate } from '@/utils/dates'
import { makeCompletion } from '@/utils/completions'
import { CompletionCheck } from '@/features/today/CompletionCheck'
import { toast } from '@/components/common/Toast'
import { Card } from '@/components/common/Card'
import type { DateKey } from '@/types'
import { Flame } from 'lucide-react'
import { streakFor } from '@/services/streakFor'

export function DayDetail({ date }: { date: DateKey }) {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const setCompletion = useAppStore((s) => s.setCompletion)
  const removeCompletion = useAppStore((s) => s.removeCompletion)

  const future = isFutureDate(date)
  const info = classifyDay(date, activities, completions, sessions, freezes)
  const detail = dayDetail(date, activities, completions, sessions)

  const toggle = (activityId: string, done: boolean) => {
    if (future) return toast.error('Future days cannot be marked complete')
    if (done) removeCompletion(activityId, date)
    else setCompletion(makeCompletion(activityId, date, { source: 'manual' }))
    toast.success(done ? 'Marked incomplete' : 'Marked complete')
  }

  const title = format(fromDateKey(date), 'EEEE d MMMM yyyy')
  const isToday = date === todayKey()

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        {isToday && <span className="text-xs font-medium text-[#52e6a3]">Today</span>}
      </div>
      <p className="text-xs text-muted mb-4 capitalize">{info.state === 'unscheduled' ? 'Nothing scheduled' : info.state === 'future' ? 'Upcoming' : `${info.completed} of ${info.required} done`}</p>

      {detail.items.length === 0 ? (
        <p className="text-sm text-muted py-4">No activities on this day.</p>
      ) : (
        <ul className="space-y-2">
          {detail.items.map(({ activity: a, required, completion, done }) => {
            const streak = streakFor(a, completions, sessions, freezes, 1, fromDateKey(date)).current
            const tp = a.type === 'timed' ? timedProgress(a, sessions, completion, date) : null
            return (
              <li key={a.id} className="glass flex items-center gap-3 rounded-[16px] p-3">
                {a.type !== 'timed' ? (
                  <CompletionCheck done={done} onToggle={() => toggle(a.id, done)} label={`Mark ${a.name} ${done ? 'incomplete' : 'complete'} on ${date}`} />
                ) : (
                  <span className="grid h-9 w-9 shrink-0 place-items-center text-sm" aria-hidden>{a.icon}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{a.icon} {a.name}{!required && <span className="ml-2 text-[10px] text-muted">extra</span>}</p>
                  <p className="text-xs text-muted truncate">
                    {tp ? `${formatClock(tp.accumulatedSeconds)} of ${formatClock(tp.targetSeconds)}` : a.category}
                  </p>
                </div>
                <span className="flex items-center gap-1 text-xs text-muted tabular-nums" title="Streak as of this day">
                  <Flame size={12} className={streak > 0 ? 'text-[#ffb86b]' : ''} aria-hidden />{streak}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-5">
        <h3 className="text-xs font-medium text-muted mb-2">Focus sessions</h3>
        {detail.sessions.length === 0 ? (
          <p className="text-sm text-muted">No focus sessions.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {detail.sessions.map((s) => (
              <li key={s.id} className="flex justify-between py-2">
                <span className="text-muted">{new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {s.mode}</span>
                <span className="tabular-nums">{s.status === 'cancelled' ? 'Cancelled' : formatClock(s.accumulatedSeconds)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
