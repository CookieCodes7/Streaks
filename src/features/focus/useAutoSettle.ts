import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { hasElapsedTarget, nextPomodoroAfterWork, createSession } from '@/services/timer'
import { commitSession } from '@/services/focusActions'
import { playChime, notify } from '@/services/alerts'
import { toast } from '@/components/common/Toast'
import { selectActiveSession } from './useFocusSession'
import { todayKey } from '@/utils/dates'

/**
 * Global watcher mounted once in the app shell. When any countdown or pomodoro
 * phase reaches zero, it saves the session and (for pomodoro) starts the next
 * phase if auto-transition is enabled. Works even when the Focus page is not open.
 */
export function useAutoSettle(nowMs: number) {
  useEffect(() => {
    const state = useAppStore.getState()
    const active = selectActiveSession(state.sessions)
    if (!active || !hasElapsedTarget(active, nowMs)) return

    const { settings, sessions, upsertSession } = state
    const cfg = settings.pomodoro

    if (active.mode === 'pomodoro' && active.phase === 'work') {
      const saved = commitSession(active, nowMs)
      const blocksToday = sessions.filter(
        (s) => s.mode === 'pomodoro' && s.phase === 'work' && s.status === 'completed' && s.date === todayKey(new Date(nowMs)),
      ).length + 1
      const step = nextPomodoroAfterWork(blocksToday, cfg)
      if (cfg.autoTransition) {
        upsertSession(createSession({ mode: 'pomodoro', phase: step.phase, targetSeconds: step.seconds, pomodoroIndex: step.pomodoroIndex }, nowMs))
      }
      if (settings.focusCompleteAlerts) {
        playChime(settings.soundEnabled)
        notify('Focus block complete', `Time for a ${step.phase === 'longBreak' ? 'long' : 'short'} break`, settings.notificationsEnabled)
      }
      toast.success(`Work block saved (${Math.round(saved.accumulatedSeconds / 60)} min)`)
      return
    }

    if (active.mode === 'pomodoro') {
      // A break ended: record it (never counts as focus) and wait for the user.
      commitSession(active, nowMs)
      playChime(settings.soundEnabled)
      notify('Break over', 'Ready for the next focus block', settings.notificationsEnabled)
      toast.success('Break finished')
      return
    }

    // Countdown reached zero.
    const saved = commitSession(active, nowMs)
    if (settings.focusCompleteAlerts) {
      playChime(settings.soundEnabled)
      notify('Focus complete', `${Math.round((active.targetSeconds ?? 0) / 60)} min session saved`, settings.notificationsEnabled)
    }
    toast.success(`Session complete (${Math.round(saved.accumulatedSeconds / 60)} min saved)`)
  }, [nowMs])
}
