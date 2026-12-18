import { useAppStore } from '@/store/useAppStore'
import { notify } from './alerts'
import { weekdayOf, todayKey } from '@/utils/dates'
import { isRequiredOn } from '@/utils/schedule'
import type { Activity } from '@/types'

/** HH:MM for a Date in local time. */
export function hhmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Reminders due at this exact minute for activities required today.
 * Pure: takes a clock so it can be tested without timers.
 */
export function remindersDueAt(activities: Activity[], now: Date, completedToday: (id: string) => boolean): Array<{ activity: Activity; time: string }> {
  const time = hhmm(now)
  const today = todayKey(now)
  return activities
    .filter((a) => !a.archivedAt && a.reminderEnabled && a.reminderTimes.includes(time))
    .filter((a) => isRequiredOn(a, today) && !completedToday(a.id))
    .map((a) => ({ activity: a, time }))
}

/**
 * Fires reminders once per (activity, time, day). A key of the form
 * `${date}|${activityId}|${time}` is recorded so repeated ticks in the same
 * minute do not notify twice.
 */
const fired = new Set<string>()

export function checkReminders(now: Date = new Date()): number {
  const s = useAppStore.getState()
  const due = remindersDueAt(s.activities, now, (id) =>
    s.completions.some((c) => c.activityId === id && c.date === todayKey(now)),
  )
  let count = 0
  for (const { activity, time } of due) {
    const key = `${todayKey(now)}|${activity.id}|${time}`
    if (fired.has(key)) continue
    fired.add(key)
    notify(`Reminder: ${activity.name}`, `Scheduled for ${time}`, s.settings.notificationsEnabled)
    count++
  }
  return count
}

export { weekdayOf }
