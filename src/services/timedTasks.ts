import type { Activity, Completion, FocusSession, DateKey } from '@/types'
import { countsAsFocus } from './timer'
import { isRequiredOn } from '@/utils/schedule'
import { makeCompletion } from '@/utils/completions'

/** Seconds of focus credited to an activity on a given date. */
export function secondsOnDate(sessions: FocusSession[], activityId: string, date: DateKey): number {
  return sessions
    .filter((s) => s.activityId === activityId && s.date === date && countsAsFocus(s))
    .reduce((a, s) => a + s.accumulatedSeconds, 0)
}

export interface TimedProgress {
  targetSeconds: number
  accumulatedSeconds: number
  remainingSeconds: number
  percent: number
  completed: boolean
  /** true when completion was granted by manual override rather than reaching the target. */
  manual: boolean
}

export function timedProgress(
  activity: Activity,
  sessions: FocusSession[],
  completion: Completion | undefined,
  date: DateKey,
): TimedProgress {
  const target = activity.targetSeconds ?? 0
  const accumulated = secondsOnDate(sessions, activity.id, date)
  const reached = target > 0 && accumulated >= target
  const manual = completion?.source === 'manual' && !reached
  const completed = reached || manual
  return {
    targetSeconds: target,
    accumulatedSeconds: accumulated,
    remainingSeconds: Math.max(0, target - accumulated),
    percent: target > 0 ? Math.min(100, Math.round((accumulated / target) * 100)) : 0,
    completed,
    manual,
  }
}

/**
 * Reconciles the timed completion record with accumulated focus time.
 * Returns the completion to store, or null to remove it.
 * - Reaching the target creates a timer-sourced completion.
 * - Falling below the target after a history edit removes timer-sourced completions
 *   but preserves manual overrides.
 */
export function reconcileTimedCompletion(
  activity: Activity,
  sessions: FocusSession[],
  existing: Completion | undefined,
  date: DateKey,
): Completion | null | 'unchanged' {
  const accumulated = secondsOnDate(sessions, activity.id, date)
  const target = activity.targetSeconds ?? 0
  const reached = target > 0 && accumulated >= target

  if (reached) {
    if (existing?.source === 'timer' && existing.seconds === accumulated) return 'unchanged'
    return makeCompletion(activity.id, date, {
      id: existing?.id,
      seconds: accumulated,
      source: 'timer',
      createdAt: existing?.createdAt,
    })
  }
  if (existing?.source === 'timer') return null
  if (existing) return 'unchanged'
  return 'unchanged'
}

export function isTimedRequired(activity: Activity, date: DateKey): boolean {
  return activity.type === 'timed' && isRequiredOn(activity, date)
}
