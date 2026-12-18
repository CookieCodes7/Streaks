import type { Activity, Completion, FocusSession, DateKey, StreakFreeze } from '@/types'
import { isRequiredOn } from '@/utils/schedule'
import { isFutureDate } from '@/utils/dates'
import { isDoneForActivity } from './analytics'

export type DayState = 'future' | 'unscheduled' | 'completed' | 'partial' | 'missed' | 'frozen' | 'pending'

/**
 * Classify a single day for the calendar.
 *  - future: after today, never marked.
 *  - unscheduled: nothing required (never shown as missed).
 *  - completed: every required item done.
 *  - partial: some done.
 *  - frozen: nothing done, but every undone item is protected by a freeze.
 *  - pending: today, not all done yet.
 *  - missed: a past required day with nothing done.
 */
export function classifyDay(
  date: DateKey,
  activities: Activity[],
  completions: Completion[],
  sessions: FocusSession[],
  freezes: StreakFreeze[],
  now: Date = new Date(),
): { state: DayState; required: number; completed: number } {
  if (isFutureDate(date, now)) return { state: 'future', required: 0, completed: 0 }

  const today = date === localKey(now)
  let required = 0
  let completed = 0
  let frozenCount = 0
  for (const a of activities) {
    if (!isRequiredOn(a, date)) continue
    required++
    const c = completions.find((x) => x.activityId === a.id && x.date === date)
    if (isDoneForActivity(a, c, sessions, date)) completed++
    else if (freezes.some((f) => f.activityId === a.id && f.protectedDate === date)) frozenCount++
  }
  if (required === 0) return { state: 'unscheduled', required, completed }
  if (completed === required) return { state: 'completed', required, completed }
  if (completed > 0) return { state: 'partial', required, completed }
  if (today) return { state: 'pending', required, completed }
  if (frozenCount === required - completed && frozenCount > 0) return { state: 'frozen', required, completed }
  return { state: 'missed', required, completed }
}

function localKey(d: Date): DateKey {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Sessions and completions that belong to a single date, for the day detail view. */
export function dayDetail(date: DateKey, activities: Activity[], completions: Completion[], sessions: FocusSession[]) {
  return {
    items: activities
      .filter((a) => isRequiredOn(a, date) || completions.some((c) => c.activityId === a.id && c.date === date))
      .map((a) => ({
        activity: a,
        required: isRequiredOn(a, date),
        completion: completions.find((c) => c.activityId === a.id && c.date === date),
        done: isDoneForActivity(a, completions.find((c) => c.activityId === a.id && c.date === date), sessions, date),
      })),
    sessions: sessions.filter((s) => s.date === date).sort((x, y) => x.startedAt - y.startedAt),
  }
}
