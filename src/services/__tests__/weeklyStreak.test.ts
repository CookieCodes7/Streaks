import { describe, it, expect } from 'vitest'
import type { Activity, Completion } from '@/types'
import { perWeekStreak, weekKey } from '../weeklyStreak'

const act = (over: Partial<Activity> = {}): Activity => ({
  id: 'gym', name: 'Gym', description: '', icon: '', color: '', category: 'Fitness', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'perWeek', count: 3 }, startDate: '2026-01-05',
  notes: '', createdAt: '', updatedAt: '', ...over,
})
const c = (date: string): Completion => ({ id: date, activityId: 'gym', date, source: 'manual', createdAt: '', updatedAt: '' })

// Monday-start weeks: 2026-01-05 (W1), 01-12 (W2), 01-19 (W3), 01-26 (W4)
const NOW_W4 = new Date('2026-01-28T12:00:00')

describe('per-week streak', () => {
  it('any three days in a week count, not specific weekdays', () => {
    const cs = [c('2026-01-05'), c('2026-01-07'), c('2026-01-09')] // Mon, Wed, Fri
    const r = perWeekStreak(act(), cs, [], [], 1, new Date('2026-01-10T12:00:00'))
    expect(r.currentWeekDone).toBe(3)
    expect(r.current).toBe(1) // this week (W2) is 0 so far; W1 met target
  })

  it('a week meeting its target extends the run', () => {
    const cs = [
      c('2026-01-05'), c('2026-01-06'), c('2026-01-07'),   // W1: 3
      c('2026-01-12'), c('2026-01-13'), c('2026-01-14'),   // W2: 3
    ]
    expect(perWeekStreak(act(), cs, [], [], 1, new Date('2026-01-15T12:00:00')).current).toBe(2)
  })

  it('a finished week below target breaks the streak', () => {
    const cs = [
      c('2026-01-05'), c('2026-01-06'), c('2026-01-07'), // W1 met
      c('2026-01-12'),                                    // W2 only 1 of 3
      c('2026-01-19'), c('2026-01-20'), c('2026-01-21'),  // W3 met
    ]
    const r = perWeekStreak(act(), cs, [], [], 1, new Date('2026-01-22T12:00:00'))
    expect(r.current).toBe(1)
    expect(r.longest).toBe(1)
  })

  it('the in-progress week never breaks an active run', () => {
    const cs = [c('2026-01-05'), c('2026-01-06'), c('2026-01-07'), c('2026-01-12'), c('2026-01-13'), c('2026-01-14')]
    // Today is Wed of W3 with nothing done yet
    expect(perWeekStreak(act(), cs, [], [], 1, new Date('2026-01-21T12:00:00')).current).toBe(2)
  })

  it('a frozen week keeps the run alive instead of breaking it', () => {
    // W1 (5 Jan) met, W2 (12 Jan) empty but a freeze protects 13 Jan, W3 (19 Jan) met.
    // Today (22 Jan) sits in W3, so W3 counts as the in-progress week.
    // Run: W1 +1, W2 frozen +1, W3 met (current week) +1 = 3.
    // Without the freeze, W2 would reset the run and the result would be 1.
    const cs = [c('2026-01-05'), c('2026-01-06'), c('2026-01-07'), c('2026-01-19'), c('2026-01-20'), c('2026-01-21')]
    const freeze = [{ id: 'f', activityId: 'gym', protectedDate: '2026-01-13', createdAt: '' }]
    expect(perWeekStreak(act(), cs, [], freeze, 1, new Date('2026-01-22T12:00:00')).current).toBe(3)
    expect(perWeekStreak(act(), cs, [], [], 1, new Date('2026-01-22T12:00:00')).current).toBe(1)
  })

  it('reports target and current week progress', () => {
    const r = perWeekStreak(act(), [c('2026-01-26'), c('2026-01-27')], [], [], 1, NOW_W4)
    expect(r.target).toBe(3)
    expect(r.currentWeekDone).toBe(2)
  })

  it('week boundary follows first-day-of-week setting', () => {
    // 2026-01-04 is a Sunday; with Sunday-start it belongs to the week beginning 01-04
    expect(weekKey('2026-01-04', 0)).toBe('2026-01-04')
    expect(weekKey('2026-01-04', 1)).toBe('2025-12-29')
  })

  it('non per-week activities return a zeroed result', () => {
    expect(perWeekStreak(act({ schedule: { kind: 'daily' } }), [], [], [], 1).current).toBe(0)
  })
})
