import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store/useAppStore'
import type { FocusSession } from '@/types'
import { isFinished, pause, resume, createSession, cancel, hasElapsedTarget } from '@/services/timer'
import { commitSession, abandonSession } from '@/services/focusActions'
import { playChime, notify } from '@/services/alerts'
import { toast } from '@/components/common/Toast'

/** The single open session (running or paused). At most one may exist. */
export function selectActiveSession(sessions: FocusSession[]): FocusSession | undefined {
  return sessions.find((s) => s.status === 'running' || s.status === 'paused')
}

export function useActiveSession(): FocusSession | undefined {
  return useAppStore((s) => selectActiveSession(s.sessions))
}

/**
 * Returns actions bound to the one active session. Writes go straight to the
 * persisted store so refresh/reopen always restores the exact timer state.
 */
export function useFocusActions() {
  const upsertSession = useAppStore((s) => s.upsertSession)
  // Select primitives individually. A selector that returns a new object each call
  // makes Zustand re-render forever ("getSnapshot should be cached").
  const soundEnabled = useAppStore((s) => s.settings.soundEnabled)
  const notificationsEnabled = useAppStore((s) => s.settings.notificationsEnabled)
  const focusCompleteAlerts = useAppStore((s) => s.settings.focusCompleteAlerts)

  const start = (input: Parameters<typeof createSession>[0]) => {
    if (selectActiveSession(useAppStore.getState().sessions)) {
      toast.error('A session is already running. Finish or cancel it first.')
      return null
    }
    const s = createSession(input)
    upsertSession(s)
    return s
  }

  const pauseActive = () => {
    const a = selectActiveSession(useAppStore.getState().sessions)
    if (a) upsertSession(pause(a))
  }

  const resumeActive = () => {
    const a = selectActiveSession(useAppStore.getState().sessions)
    if (a) upsertSession(resume(a))
  }

  const finishActive = () => {
    const a = selectActiveSession(useAppStore.getState().sessions)
    if (!a) return
    const final = commitSession(a)
    toast.success(`Saved ${Math.round(final.accumulatedSeconds / 60)} min of focus`)
  }

  const cancelActive = () => {
    const a = selectActiveSession(useAppStore.getState().sessions)
    if (a) abandonSession(a)
  }

  /** Called on timer tick and on app load: auto-complete when a countdown reached zero. */
  const settleIfElapsed = (nowMs: number = Date.now()) => {
    const a = selectActiveSession(useAppStore.getState().sessions)
    if (!a || !hasElapsedTarget(a, nowMs)) return false
    const final = commitSession(a, nowMs)
    if (focusCompleteAlerts) {
      playChime(soundEnabled)
      notify('Focus complete', `${Math.round((final.targetSeconds ?? 0) / 60)} min session saved`, notificationsEnabled)
    }
    toast.success('Session complete and saved')
    return true
  }

  return { start, pauseActive, resumeActive, finishActive, cancelActive, settleIfElapsed }
}

/** Auto-settles countdown sessions that elapsed while the app was closed, once on mount. */
export function useSettleOnLoad(settle: () => boolean) {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return
    ran.current = true
    settle()
  }, [settle])
}

export { isFinished, cancel }
