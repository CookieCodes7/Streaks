import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { Button } from '@/components/common/Button'
import { Play, Flame, Check } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { timedProgress } from '@/services/timedTasks'
import { reconcileTimedCompletion } from '@/services/timedTasks'
import { makeCompletion } from '@/utils/completions'
import { formatClock } from '@/features/focus/FocusRing'
import { streakFor } from '@/services/streakFor'
import { toast } from '@/components/common/Toast'
import { cn } from '@/lib/cn'
import type { TodayItem } from './useToday'
import type { DateKey } from '@/types'
import { useActiveSession } from '@/features/focus/useFocusSession'
import { isFutureDate } from '@/utils/dates'

export function TimedActivityRow({ item, date }: { item: TodayItem; date: DateKey }) {
  const { activity } = item
  const sessions = useAppStore((s) => s.sessions)
  const completions = useAppStore((s) => s.completions)
  const upsertCompletion = useAppStore((s) => s.setCompletion)
  const removeCompletion = useAppStore((s) => s.removeCompletion)
  const freezes = useAppStore((s) => s.freezes)
  const activeSession = useActiveSession()
  const firstDayOfWeek = useAppStore((s) => s.settings.firstDayOfWeek)

  const completion = completions.find((c) => c.activityId === activity.id && c.date === date)
  const tp = timedProgress(activity, sessions, completion, date)
  const streak = streakFor(activity, completions, sessions, freezes, firstDayOfWeek).current
  const isLiveHere = activeSession?.activityId === activity.id
  const future = isFutureDate(date)

  const markManually = () => {
    if (future) return toast.error('Future days cannot be marked complete')
    if (completion?.source === 'manual') {
      // Remove manual override; recompute from sessions.
      const r = reconcileTimedCompletion(activity, sessions, undefined, date)
      if (r && r !== 'unchanged') upsertCompletion(r)
      else removeCompletion(activity.id, date)
      toast.success('Manual completion removed')
      return
    }
    upsertCompletion(makeCompletion(activity.id, date, { source: 'manual' }))
    toast.success(`${activity.name} marked complete`)
  }

  return (
    <motion.li layout className="list-none">
      <Card
        interactive
        className={cn(
          'relative overflow-hidden p-4 sm:p-5',
          tp.completed && 'ring-1 ring-inset ring-[#52e6a3]/15 bg-[linear-gradient(120deg,rgba(82,230,163,0.06),transparent_60%)]',
          isLiveHere && 'ring-1 ring-inset ring-[#8b7cff]/40 shadow-[0_0_40px_-12px_rgba(139,124,255,0.5)]',
        )}
      >
        <span aria-hidden className="pointer-events-none absolute -left-10 -top-10 h-28 w-28 rounded-full bg-[#43d9d0]/10 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/[0.05] text-lg ring-1 ring-inset ring-white/[0.08]" aria-hidden>
            {activity.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[11px] font-medium uppercase tracking-[0.14em] text-[#43d9d0]">Timed · {activity.category}</p>
            <p className={cn('font-display truncate text-[15px] font-semibold', tp.completed && 'text-muted')}>{activity.name}</p>
          </div>
          <GlowBadge tone={streak > 0 ? 'orange' : 'cyan'} className="shrink-0">
            <Flame size={12} className={cn(streak > 0 && 'animate-flame')} aria-hidden />
            <span title="Current streak">{streak}</span>
          </GlowBadge>
        </div>

        <div className="relative mt-4 flex items-end justify-between gap-3">
          <p className="font-display text-2xl font-semibold tabular-nums leading-none">
            {formatClock(tp.accumulatedSeconds)}
            <span className="ml-1.5 text-sm font-normal text-muted">/ {formatClock(tp.targetSeconds)}</span>
          </p>
          <span className="text-xs tabular-nums text-muted">{tp.percent}%{tp.manual && ' · manual'}</span>
        </div>

        <div className="relative mt-3 progress-track h-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tp.percent} aria-label={`${activity.name} time progress`}>
          <div className="progress-fill" style={{ width: `${tp.percent}%` }} />
        </div>

        <div className="relative mt-4 flex flex-wrap gap-2">
          {!tp.completed && !future && (
            <Link
              to={`/focus?task=${activity.id}`}
              className={cn(
                'btn-crystal h-8 px-3 text-[13px] font-medium no-underline',
                isLiveHere ? 'btn-focus' : 'btn-primary',
              )}
            >
              <Play size={14} />{isLiveHere ? 'Session running' : 'Start focus'}
            </Link>
          )}
          {!future && (
            <Button size="sm" variant="secondary" onClick={markManually}>
              <Check size={14} />{completion?.source === 'manual' ? 'Undo manual' : 'Mark complete'}
            </Button>
          )}
        </div>
      </Card>
    </motion.li>
  )
}
