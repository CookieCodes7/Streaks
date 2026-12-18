import { describe, it, expect } from 'vitest'
import {
  createSession, elapsedSeconds, remainingSeconds, pause, resume, finish, cancel,
  hasElapsedTarget, nextPomodoroAfterWork, countsAsFocus, focusSecondsOf,
} from '../timer'
import { DEFAULT_SETTINGS } from '@/store/defaults'

const T0 = Date.parse('2026-01-05T09:00:00')
const sec = (n: number) => T0 + n * 1000

describe('timestamp-based timer', () => {
  it('elapsed time is derived from the clock, not from ticks', () => {
    expect(elapsedSeconds(createSession({ mode: 'stopwatch' }, T0), sec(90))).toBe(90)
  })

  it('pause banks elapsed time and freezes it', () => {
    const s = pause(createSession({ mode: 'stopwatch' }, T0), sec(60))
    expect(elapsedSeconds(s, sec(500))).toBe(60)
  })

  it('resume continues from banked time', () => {
    let s = pause(createSession({ mode: 'stopwatch' }, T0), sec(60))
    s = resume(s, sec(100))
    expect(elapsedSeconds(s, sec(130))).toBe(90)
  })

  it('multiple pause/resume cycles accumulate correctly', () => {
    let s = createSession({ mode: 'stopwatch' }, T0)
    s = pause(s, sec(30)); s = resume(s, sec(50))
    s = pause(s, sec(80)); s = resume(s, sec(200))
    expect(elapsedSeconds(s, sec(210))).toBe(30 + 30 + 10)
  })

  it('countdown remaining survives a JSON round-trip (simulated reload)', () => {
    const s = createSession({ mode: 'countdown', targetSeconds: 600 }, T0)
    const restored = JSON.parse(JSON.stringify(s)) as typeof s
    expect(remainingSeconds(restored, sec(240))).toBe(360)
  })

  it('countdown reaching zero is detected even if the app was closed', () => {
    expect(hasElapsedTarget(createSession({ mode: 'countdown', targetSeconds: 600 }, T0), sec(700))).toBe(true)
  })

  it('finish caps countdown at target, never over-credits', () => {
    expect(finish(createSession({ mode: 'countdown', targetSeconds: 600 }, T0), sec(900)).accumulatedSeconds).toBe(600)
  })

  it('finish records partial progress for an early stop', () => {
    expect(finish(createSession({ mode: 'countdown', targetSeconds: 600 }, T0), sec(125)).accumulatedSeconds).toBe(125)
  })

  it('cancel marks the session cancelled and excludes it from focus', () => {
    const c = cancel(createSession({ mode: 'stopwatch' }, T0), sec(40))
    expect(c.status).toBe('cancelled')
    expect(countsAsFocus(c)).toBe(false)
  })

  it('cancelled sessions are excluded from focus totals', () => {
    const done = finish(createSession({ mode: 'stopwatch' }, T0), sec(600))
    const cancelled = cancel(createSession({ mode: 'stopwatch' }, T0), sec(900))
    expect(focusSecondsOf([done, cancelled])).toBe(600)
  })

  it('pause and resume are idempotent', () => {
    const p = pause(createSession({ mode: 'stopwatch' }, T0), sec(10))
    expect(pause(p, sec(20))).toBe(p)
    const r = resume(p, sec(30))
    expect(resume(r, sec(40))).toBe(r)
  })
})

describe('pomodoro transitions', () => {
  it('short break after non-final work blocks', () => {
    const step = nextPomodoroAfterWork(1, DEFAULT_SETTINGS.pomodoro)
    expect(step.phase).toBe('shortBreak')
    expect(step.seconds).toBe(5 * 60)
  })

  it('long break after every configured number of work blocks', () => {
    const cfg = { ...DEFAULT_SETTINGS.pomodoro, longBreakEvery: 4 }
    expect(nextPomodoroAfterWork(3, cfg).phase).toBe('shortBreak')
    expect(nextPomodoroAfterWork(4, cfg).phase).toBe('longBreak')
    expect(nextPomodoroAfterWork(8, cfg).phase).toBe('longBreak')
  })

  it('break sessions never count as focus time', () => {
    const brk = finish(createSession({ mode: 'pomodoro', targetSeconds: 300, phase: 'shortBreak' }, T0), sec(300))
    expect(focusSecondsOf([brk])).toBe(0)
  })
})
