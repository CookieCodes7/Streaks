import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import type { Activity, Completion, DateKey, FocusSession, StreakFreeze } from '@/types'
import { isRequiredOn } from '@/utils/schedule'
import { isCompletionDone, completionFor } from '@/utils/progress'
import { streakFor } from '@/services/streakFor'

export interface TodayItem {
  activity: Activity
  completion?: Completion
  done: boolean
  streak: number
}

export interface DaySummary {
  items: TodayItem[]
  total: number
  completed: number
  remaining: number
  percent: number
}

/** Pure selector, exported for tests. */
export function buildDaySummary(
  activities: Activity[],
  completions: Completion[],
  date: DateKey,
  now: Date = new Date(),
  sessions: FocusSession[] = [],
  freezes: StreakFreeze[] = [],
  firstDayOfWeek: 0 | 1 = 1,
): DaySummary {
  const items: TodayItem[] = activities
    .filter((a) => isRequiredOn(a, date))
    .map((a) => {
      const completion = completionFor(completions, a.id, date)
      return {
        activity: a,
        completion,
        done: isCompletionDone(a, completion),
        streak: streakFor(a, completions, sessions, freezes, firstDayOfWeek, now).current,
      }
    })
    .sort((x, y) => Number(x.done) - Number(y.done) || x.activity.name.localeCompare(y.activity.name))

  const total = items.length
  const completed = items.filter((i) => i.done).length
  return {
    items,
    total,
    completed,
    remaining: total - completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  }
}

export function useDaySummary(date: DateKey) {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDayOfWeek = useAppStore((s) => s.settings.firstDayOfWeek)
  return useMemo(
    () => buildDaySummary(activities, completions, date, new Date(), sessions, freezes, firstDayOfWeek),
    [activities, completions, date, sessions, freezes, firstDayOfWeek],
  )
}
