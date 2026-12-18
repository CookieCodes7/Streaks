import { useAppStore } from '@/store/useAppStore'
import type { FocusSession, Completion } from '@/types'
import { reconcileTimedCompletion } from './timedTasks'
import { cancel, finish } from './timer'
import { toast } from '@/components/common/Toast'

/**
 * Persist a finished focus session and reconcile the linked timed task.
 * Single place where session outcomes propagate to completions, so the
 * dashboard, streaks, calendar and analytics all read consistent data.
 */
export function commitSession(session: FocusSession, nowMs: number = Date.now()): FocusSession {
  const state = useAppStore.getState()
  const final = session.status === 'running' || session.status === 'paused'
    ? finish(session, nowMs)
    : session

  state.upsertSession(final)

  if (final.activityId && final.phase === 'work') {
    const activity = state.activities.find((a) => a.id === final.activityId)
    if (activity && activity.type === 'timed') {
      const fresh = useAppStore.getState()
      const existing: Completion | undefined = fresh.completions.find(
        (c) => c.activityId === activity.id && c.date === final.date,
      )
      const result = reconcileTimedCompletion(activity, fresh.sessions, existing, final.date)
      if (result === null) fresh.removeCompletion(activity.id, final.date)
      else if (result !== 'unchanged') fresh.setCompletion(result)
      if (result !== 'unchanged' && result !== null) {
        toast.success(`${activity.name} target reached`)
      }
    }
  }
  return final
}

/** Discard a session but keep its record (cancelled sessions never inflate totals). */
export function abandonSession(session: FocusSession, nowMs: number = Date.now()): void {
  useAppStore.getState().upsertSession(cancel(session, nowMs))
}
