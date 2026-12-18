import type { Activity, Completion, DateKey } from '@/types'

/**
 * A completion counts toward "done" for an activity:
 * - plain habits: any completion record exists for the date.
 * - measurable habits: recorded value has reached the target (manual completion
 *   is represented by a completion with value === undefined and manual flag handled by caller).
 */
export function isCompletionDone(activity: Activity, completion: Completion | undefined): boolean {
  if (!completion) return false
  if (activity.type === 'habit') return true
  if (activity.targetValue === undefined) return true
  return (completion.value ?? 0) >= activity.targetValue
}

export function progressRatio(activity: Activity, completion: Completion | undefined): number {
  if (!completion) return 0
  if (activity.type === 'habit' || !activity.targetValue) return isCompletionDone(activity, completion) ? 1 : 0
  return Math.min(1, (completion.value ?? 0) / activity.targetValue)
}

export function completionFor(
  completions: Completion[],
  activityId: string,
  date: DateKey,
): Completion | undefined {
  return completions.find((c) => c.activityId === activityId && c.date === date)
}
