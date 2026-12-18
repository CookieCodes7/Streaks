import type { FocusSession, SessionPhase, TimerMode, PomodoroConfig } from '@/types'
import { newId } from '@/utils/ids'
import { todayKey } from '@/utils/dates'

/**
 * Timer engine. Pure functions over timestamps.
 * The source of truth for elapsed time is always:
 *   accumulatedSeconds + (now - segmentStartedAt) when running.
 * Nothing here depends on setInterval; callers may re-render on a tick.
 */

export interface NewSessionInput {
  mode: TimerMode
  activityId?: string
  targetSeconds?: number
  phase?: SessionPhase
  pomodoroIndex?: number
}

export function createSession(input: NewSessionInput, nowMs: number = Date.now()): FocusSession {
  return {
    id: newId(),
    activityId: input.activityId,
    mode: input.mode,
    phase: input.phase ?? 'work',
    status: 'running',
    segmentStartedAt: nowMs,
    accumulatedSeconds: 0,
    targetSeconds: input.mode === 'stopwatch' ? undefined : input.targetSeconds,
    startedAt: nowMs,
    pomodoroIndex: input.pomodoroIndex,
    date: todayKey(new Date(nowMs)),
    createdAt: new Date(nowMs).toISOString(),
  }
}

/** Total elapsed seconds at a given instant, respecting pauses. */
export function elapsedSeconds(s: FocusSession, nowMs: number = Date.now()): number {
  if (s.status === 'running' && s.segmentStartedAt !== undefined) {
    return s.accumulatedSeconds + Math.max(0, (nowMs - s.segmentStartedAt) / 1000)
  }
  return s.accumulatedSeconds
}

/** Remaining seconds for a countdown/pomodoro phase; undefined for stopwatch. */
export function remainingSeconds(s: FocusSession, nowMs: number = Date.now()): number | undefined {
  if (s.targetSeconds === undefined) return undefined
  return Math.max(0, s.targetSeconds - elapsedSeconds(s, nowMs))
}

export function isFinished(s: FocusSession, nowMs: number = Date.now()): boolean {
  const rem = remainingSeconds(s, nowMs)
  return rem !== undefined && rem <= 0
}

export function pause(s: FocusSession, nowMs: number = Date.now()): FocusSession {
  if (s.status !== 'running') return s
  return {
    ...s,
    status: 'paused',
    accumulatedSeconds: elapsedSeconds(s, nowMs),
    segmentStartedAt: undefined,
  }
}

export function resume(s: FocusSession, nowMs: number = Date.now()): FocusSession {
  if (s.status !== 'paused') return s
  return { ...s, status: 'running', segmentStartedAt: nowMs }
}

/**
 * Cap elapsed time at the target so a countdown that ended while the app was
 * closed records exactly its target, not the wall-clock overshoot.
 */
export function finish(s: FocusSession, nowMs: number = Date.now()): FocusSession {
  let total = elapsedSeconds(s, nowMs)
  if (s.targetSeconds !== undefined) total = Math.min(total, s.targetSeconds)
  return {
    ...s,
    status: 'completed',
    accumulatedSeconds: round1(total),
    segmentStartedAt: undefined,
    endedAt: nowMs,
  }
}

export function cancel(s: FocusSession, nowMs: number = Date.now()): FocusSession {
  return {
    ...s,
    status: 'cancelled',
    accumulatedSeconds: round1(elapsedSeconds(s, nowMs)),
    segmentStartedAt: undefined,
    endedAt: nowMs,
  }
}

/** Countdown/pomodoro sessions that reached zero while the page was closed. */
export function hasElapsedTarget(s: FocusSession, nowMs: number = Date.now()): boolean {
  return (s.status === 'running' || s.status === 'paused') && isFinished(s, nowMs)
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}

export interface PomodoroStep {
  phase: SessionPhase
  seconds: number
  pomodoroIndex: number
}

/**
 * Determine the next pomodoro phase after a work block.
 * Long break occurs after every `longBreakEvery` completed work blocks.
 */
export function nextPomodoroAfterWork(completedWorkBlocks: number, cfg: PomodoroConfig): PomodoroStep {
  const isLong = completedWorkBlocks > 0 && completedWorkBlocks % cfg.longBreakEvery === 0
  return isLong
    ? { phase: 'longBreak', seconds: cfg.longBreakMinutes * 60, pomodoroIndex: completedWorkBlocks }
    : { phase: 'shortBreak', seconds: cfg.shortBreakMinutes * 60, pomodoroIndex: completedWorkBlocks }
}

/** Work seconds credited to a task. Breaks never count as focus time. */
export function countsAsFocus(s: FocusSession): boolean {
  return s.phase === 'work' && s.status === 'completed'
}

export function focusSecondsOf(sessions: FocusSession[]): number {
  return sessions.filter(countsAsFocus).reduce((a, s) => a + s.accumulatedSeconds, 0)
}
