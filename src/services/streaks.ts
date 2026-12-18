import type { Activity, Completion, DateKey, StreakFreeze, FocusSession } from '@/types'
import { isCompletionDone } from '@/utils/progress'
import { isWithinWindow, isScheduledOn } from '@/utils/schedule'
import { fromDateKey, shiftDay, todayKey } from '@/utils/dates'
import { secondsOnDate } from './timedTasks'

export interface StreakStats {
  current: number
  longest: number
  completedScheduled: number
  missedScheduled: number
  frozenDates: DateKey[]
  completionRate: number
  nextMilestone: number | null
}

export const MILESTONES = [3, 7, 14, 30, 60, 100, 365] as const

export function nextMilestoneAfter(streak: number): number | null {
  return MILESTONES.find((m) => m > streak) ?? null
}

/**
 * Per-activity streak engine.
 *
 * Calendar walk from startDate through today:
 *  - Scheduled + done            -> run++ (duplicates counted once by date)
 *  - Scheduled + frozen           -> run preserved, date recorded as frozen
 *  - Scheduled + not done, past   -> run = 0, counted as missed
 *  - Scheduled + not done, today  -> pending, does not break yet
 *  - Unscheduled / outside window -> ignored
 *
 * Future-dated completions never count.
 * Timed activities count as done when accumulated seconds reach target OR
 * a manual override completion exists.
 */
export function computeStreakStats(
  activity: Activity,
  completions: Completion[],
  sessions: FocusSession[],
  freezes: StreakFreeze[] = [],
  now: Date = new Date(),
): StreakStats {
  const today = todayKey(now)
  const empty: StreakStats = {
    current: 0, longest: 0, completedScheduled: 0, missedScheduled: 0,
    frozenDates: [], completionRate: 0, nextMilestone: MILESTONES[0],
  }
  if (fromDateKey(activity.startDate) > fromDateKey(today)) return empty

  const done = new Set<DateKey>()
  for (const c of completions) {
    if (c.activityId !== activity.id || c.date > today) continue
    if (activity.type === 'timed') {
      if (c.source === 'manual' || secondsOnDate(sessions, activity.id, c.date) >= (activity.targetSeconds ?? Infinity)) {
        done.add(c.date)
      }
    } else if (isCompletionDone(activity, c)) {
      done.add(c.date)
    }
  }
  if (activity.type === 'timed') {
    // Timer-verified days with no completion record yet still count.
    const byDate = new Set(sessions.filter((s) => s.activityId === activity.id).map((s) => s.date))
    for (const d of byDate) {
      if (d <= today && activity.targetSeconds && secondsOnDate(sessions, activity.id, d) >= activity.targetSeconds) done.add(d)
    }
  }

  const frozen = new Set(freezes.filter((f) => f.activityId === activity.id).map((f) => f.protectedDate))

  let longest = 0
  let run = 0
  let completedScheduled = 0
  let missedScheduled = 0
  const frozenDates: DateKey[] = []
  let cursor: DateKey = activity.startDate

  while (cursor <= today) {
    const counts = !activity.archivedAt || done.has(cursor)
      ? isWithinWindow(activity, cursor) && isScheduledOn(activity.schedule, cursor)
      : false
    if (counts) {
      if (done.has(cursor)) {
        run += 1
        completedScheduled += 1
        if (run > longest) longest = run
      } else if (frozen.has(cursor)) {
        frozenDates.push(cursor)
      } else if (cursor !== today) {
        missedScheduled += 1
        run = 0
      }
    }
    cursor = shiftDay(cursor, 1)
  }

  const scheduledTotal = completedScheduled + missedScheduled
  return {
    current: run,
    longest,
    completedScheduled,
    missedScheduled,
    frozenDates,
    completionRate: scheduledTotal === 0 ? 0 : Math.round((completedScheduled / scheduledTotal) * 100),
    nextMilestone: nextMilestoneAfter(run),
  }
}

/** Milestones newly reached when streak moves from `prev` to `next`. */
export function milestonesCrossed(prev: number, next: number): number[] {
  return MILESTONES.filter((m) => prev < m && next >= m)
}

export function computeStreaks(activity: Activity, completions: Completion[], sessions: FocusSession[] = [], freezes: StreakFreeze[] = [], now?: Date) {
  const s = computeStreakStats(activity, completions, sessions, freezes, now)
  return { current: s.current, longest: s.longest }
}
