import type { Activity, DateKey, Schedule } from '@/types'
import { isAfterDate, isBeforeDate, weekdayOf } from './dates'

/**
 * Whether an activity is scheduled on a given date.
 * `perWeek` schedules are flexible: every day in the week is eligible, and
 * completion counting is handled by the streak engine's week logic.
 */
export function isScheduledOn(schedule: Schedule, date: DateKey): boolean {
  switch (schedule.kind) {
    case 'daily':
      return true
    case 'weekdays':
      return schedule.days.includes(weekdayOf(date))
    case 'perWeek':
      // Flexible: any day is eligible. Weekly completion is judged by the streak engine.
      return true
  }
}

/** An activity is active on a date if the date is within its start/end window. */
export function isWithinWindow(activity: Pick<Activity, 'startDate' | 'endDate'>, date: DateKey): boolean {
  if (isBeforeDate(date, activity.startDate)) return false
  if (activity.endDate && isAfterDate(date, activity.endDate)) return false
  return true
}

/** Whether the activity should appear as a required item on this date. */
export function isRequiredOn(activity: Activity, date: DateKey): boolean {
  if (activity.archivedAt) return false
  if (!isWithinWindow(activity, date)) return false
  return isScheduledOn(activity.schedule, date)
}
