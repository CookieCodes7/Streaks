import { describe, it, expect } from 'vitest'
import type { Activity, Completion, FocusSession } from '@/types'
import { computeStreakStats, milestonesCrossed, nextMilestoneAfter } from '../streaks'
import { reconcileTimedCompletion, timedProgress } from '../timedTasks'

const base = (over: Partial<Activity> = {}): Activity => ({
  id: 'a1', name: 'Read', description: '', icon: '📖', color: '#46c987',
  category: 'Learning', type: 'habit', reminderTimes: [], reminderEnabled: false,
  schedule: { kind: 'daily' }, startDate: '2026-01-01', notes: '', createdAt: '', updatedAt: '', ...over,
})
const done = (date: string, activityId = 'a1', value?: number, source: Completion['source'] = 'manual'): Completion => ({
  id: `${activityId}-${date}`, activityId, date, value, source, createdAt: '', updatedAt: '',
})
const at = (key: string) => new Date(`${key}T12:00:00`)
const focus = (date: string, seconds: number, activityId = 'a1', status: FocusSession['status'] = 'completed', phase: FocusSession['phase'] = 'work'): FocusSession => ({
  id: `s-${date}-${seconds}-${status}`, activityId, mode: 'countdown', phase, status,
  accumulatedSeconds: seconds, startedAt: 0, date, createdAt: '',
})

describe('streak engine', () => {
  it('consecutive days build current and longest', () => {
    const s = computeStreakStats(base(), [done('2026-01-01'), done('2026-01-02'), done('2026-01-03')], [], [], at('2026-01-03'))
    expect([s.current, s.longest]).toEqual([3, 3])
  })

  it('missed past day resets current but keeps longest', () => {
    const s = computeStreakStats(base(), [done('2026-01-01'), done('2026-01-02'), done('2026-01-04')], [], [], at('2026-01-04'))
    expect([s.current, s.longest, s.missedScheduled]).toEqual([1, 2, 1])
  })

  it('today pending does not break an active streak', () => {
    expect(computeStreakStats(base(), [done('2026-01-01'), done('2026-01-02')], [], [], at('2026-01-03')).current).toBe(2)
  })

  it('unscheduled weekdays never break', () => {
    // Start on a Monday so the only scheduled days are Mon/Wed/Fri inside the run.
    const a = base({ startDate: '2026-01-05', schedule: { kind: 'weekdays', days: [1, 3, 5] } })
    const s = computeStreakStats(a, [done('2026-01-05'), done('2026-01-07'), done('2026-01-09')], [], [], at('2026-01-09'))
    expect(s.current).toBe(3)
    expect(s.missedScheduled).toBe(0)
  })

  it('skipped scheduled weekday breaks', () => {
    const a = base({ schedule: { kind: 'weekdays', days: [1, 3, 5] } })
    expect(computeStreakStats(a, [done('2026-01-05'), done('2026-01-09')], [], [], at('2026-01-09')).current).toBe(1)
  })

  it('duplicate completion records count once', () => {
    expect(computeStreakStats(base(), [done('2026-01-01'), done('2026-01-01'), done('2026-01-02')], [], [], at('2026-01-02')).current).toBe(2)
  })

  it('future completions are ignored', () => {
    expect(computeStreakStats(base(), [done('2026-01-01'), done('2026-01-05')], [], [], at('2026-01-02')).current).toBe(1)
  })

  it('measurable only counts at target', () => {
    const a = base({ type: 'measurable', targetValue: 10000 })
    expect(computeStreakStats(a, [done('2026-01-01', 'a1', 8500), done('2026-01-02', 'a1', 10000)], [], [], at('2026-01-02')).current).toBe(1)
  })

  it('activity before start has no streak', () => {
    expect(computeStreakStats(base({ startDate: '2026-02-01' }), [], [], [], at('2026-01-15')).current).toBe(0)
  })

  it('historical longest survives a later break', () => {
    const cs = ['01', '02', '03', '04', '05', '07'].map((d) => done(`2026-01-${d}`))
    expect(computeStreakStats(base(), cs, [], [], at('2026-01-07'))).toMatchObject({ current: 1, longest: 5 })
  })

  it('freeze protects a missed scheduled day and keeps the run alive', () => {
    const freeze = { id: 'f1', activityId: 'a1', protectedDate: '2026-01-02', createdAt: '' }
    const cs = [done('2026-01-01'), done('2026-01-03')]
    const s = computeStreakStats(base(), cs, [], [freeze], at('2026-01-03'))
    expect(s.current).toBe(3 - 1) // 1 and 3 done, 2 frozen: run is 2 (frozen day is neutral, not counted)
    expect(s.frozenDates).toEqual(['2026-01-02'])
    expect(s.missedScheduled).toBe(0)
  })

  it('a freeze on a future or unscheduled day has no effect', () => {
    const freeze = { id: 'f1', activityId: 'a1', protectedDate: '2026-01-20', createdAt: '' }
    const s = computeStreakStats(base(), [done('2026-01-01')], [], [freeze], at('2026-01-02'))
    expect(s.frozenDates).toEqual([])
  })

  it('completion rate reflects only scheduled days', () => {
    const a = base({ schedule: { kind: 'weekdays', days: [1] } }) // Mondays
    const s = computeStreakStats(a, [done('2026-01-05'), done('2026-01-12')], [], [], at('2026-01-19'))
    // Mondays 5,12 done, 19 pending (today) -> 2 completed, 0 missed among past
    expect(s.completionRate).toBe(100)
  })

  it('milestones crossed are reported in order', () => {
    expect(milestonesCrossed(6, 7)).toEqual([7])
    expect(milestonesCrossed(13, 31)).toEqual([14, 30])
    expect(nextMilestoneAfter(100)).toBe(365)
  })
})

describe('timed task progress', () => {
  const timed = base({ type: 'timed', targetSeconds: 7200 })

  it('accumulates multiple sessions to one daily target', () => {
    const sessions = [focus('2026-01-05', 35 * 60), focus('2026-01-05', 40 * 60), focus('2026-01-05', 45 * 60)]
    const p = timedProgress(timed, sessions, undefined, '2026-01-05')
    expect(p.accumulatedSeconds).toBe(120 * 60) // 120 min total across three sittings
    expect(p.completed).toBe(true) // 120 min equals the 7200s target exactly
  })

  it('partial progress is visible and not completed', () => {
    const sessions = [focus('2026-01-05', 35 * 60), focus('2026-01-05', 40 * 60)]
    const p = timedProgress(timed, sessions, undefined, '2026-01-05')
    expect(p.accumulatedSeconds).toBe(75 * 60)
    expect(p.remainingSeconds).toBe(45 * 60)
    expect(p.percent).toBe(63)
    expect(p.completed).toBe(false)
  })

  it('target reached by accumulated sessions completes the task', () => {
    const sessions = [focus('2026-01-05', 3600), focus('2026-01-05', 3600)]
    const p = timedProgress(timed, sessions, undefined, '2026-01-05')
    expect(p.completed).toBe(true)
    expect(p.percent).toBe(100)
  })

  it('cancelled and break sessions do not contribute', () => {
    const sessions = [
      focus('2026-01-05', 3600, 'a1', 'cancelled'),
      focus('2026-01-05', 3600, 'a1', 'completed', 'shortBreak'),
    ]
    expect(timedProgress(timed, sessions, undefined, '2026-01-05').accumulatedSeconds).toBe(0)
  })

  it('a manual override completes the task and is labelled as manual', () => {
    const manual = done('2026-01-05', 'a1', undefined, 'manual')
    const p = timedProgress(timed, [], manual, '2026-01-05')
    expect(p.completed).toBe(true)
    expect(p.manual).toBe(true)
  })

  it('reaching the target creates a timer-sourced completion', () => {
    const sessions = [focus('2026-01-05', 7200)]
    const r = reconcileTimedCompletion(timed, sessions, undefined, '2026-01-05')
    expect(r).not.toBe('unchanged')
    expect((r as Completion).source).toBe('timer')
  })

  it('a history edit below target removes timer-sourced completion', () => {
    const existing = { ...done('2026-01-05', 'a1'), source: 'timer' as const, seconds: 7200 }
    expect(reconcileTimedCompletion(timed, [], existing, '2026-01-05')).toBeNull()
  })

  it('a history edit below target keeps manual overrides', () => {
    const existing = done('2026-01-05', 'a1', undefined, 'manual')
    expect(reconcileTimedCompletion(timed, [], existing, '2026-01-05')).toBe('unchanged')
  })
})
