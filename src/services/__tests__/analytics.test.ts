import { describe, it, expect } from 'vitest'
import type { Activity, Completion, FocusSession } from '@/types'
import { dayRecords, overview, rangeToDates, heatmapLevels, focusBreakdown, habitLeaderboard } from '../analytics'
import { evaluateAchievements } from '../achievements'

const act = (id: string, over: Partial<Activity> = {}): Activity => ({
  id, name: id, description: '', icon: '✨', color: '#46c987', category: 'Personal', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-01',
  notes: '', createdAt: '', updatedAt: '', ...over,
})
const c = (activityId: string, date: string, source: Completion['source'] = 'manual', value?: number): Completion => ({
  id: `${activityId}-${date}`, activityId, date, value, source, createdAt: '', updatedAt: '',
})
const f = (date: string, seconds: number, activityId?: string, status: FocusSession['status'] = 'completed', phase: FocusSession['phase'] = 'work'): FocusSession => ({
  id: `${date}-${seconds}-${status}-${activityId ?? 'x'}-${phase}`, activityId, mode: 'countdown', phase, status,
  accumulatedSeconds: seconds, startedAt: 0, date, createdAt: '',
})

describe('day records', () => {
  it('counts required vs completed per day', () => {
    const acts = [act('a'), act('b')]
    const days = dayRecords(acts, [c('a', '2026-01-05')], [], '2026-01-05', '2026-01-05')
    expect(days[0]).toMatchObject({ required: 2, completed: 1, percent: 50 })
  })

  it('unscheduled days are not required, so they never appear as missed', () => {
    const acts = [act('a', { schedule: { kind: 'weekdays', days: [1] } })] // Mondays only
    const days = dayRecords(acts, [], [], '2026-01-06', '2026-01-06') // Tuesday
    expect(days[0].required).toBe(0)
    expect(days[0].percent).toBe(0)
  })

  it('timed activities complete only when accumulated seconds reach target', () => {
    const acts = [act('study', { type: 'timed', targetSeconds: 3600 })]
    const sessions = [f('2026-01-05', 1800, 'study'), f('2026-01-05', 1800, 'study')]
    const days = dayRecords(acts, [], sessions, '2026-01-05', '2026-01-05')
    expect(days[0].completed).toBe(1)
  })

  it('manual override completes a timed task regardless of time', () => {
    const acts = [act('study', { type: 'timed', targetSeconds: 3600 })]
    const days = dayRecords(acts, [c('study', '2026-01-05', 'manual')], [], '2026-01-05', '2026-01-05')
    expect(days[0].completed).toBe(1)
  })

  it('cancelled and break sessions do not add focus time', () => {
    const sessions = [f('2026-01-05', 600, undefined, 'cancelled'), f('2026-01-05', 300, undefined, 'completed', 'shortBreak'), f('2026-01-05', 900)]
    const days = dayRecords([], [], sessions, '2026-01-05', '2026-01-05')
    expect(days[0].focusSeconds).toBe(900)
  })
})

describe('ranges', () => {
  it('week respects first-day setting', () => {
    // 2026-01-07 is a Wednesday
    expect(rangeToDates('week', '2026-01-07', 1)).toEqual(['2026-01-05', '2026-01-11']) // Monday start
    expect(rangeToDates('week', '2026-01-07', 0)).toEqual(['2026-01-04', '2026-01-10']) // Sunday start
  })
  it('month spans the full calendar month', () => {
    expect(rangeToDates('month', '2026-02-14')).toEqual(['2026-02-01', '2026-02-28'])
  })
  it('year spans the calendar year', () => {
    expect(rangeToDates('year', '2026-06-01')).toEqual(['2026-01-01', '2026-12-31'])
  })
})

describe('overview', () => {
  it('computes rates from real records only', () => {
    const acts = [act('a'), act('b')]
    const comps = [c('a', '2026-01-05'), c('a', '2026-01-06'), c('b', '2026-01-05')]
    const days = dayRecords(acts, comps, [], '2026-01-05', '2026-01-06')
    const o = overview(days, acts, comps, [], '2026-01-05', '2026-01-06')
    expect(o.requiredTotal).toBe(4)
    expect(o.completedTotal).toBe(3)
    expect(o.completionRate).toBe(75)
    expect(o.bestHabit?.id).toBe('a')
  })

  it('empty data yields zeros, not NaN', () => {
    const o = overview([], [], [], [], '2026-01-01', '2026-01-01')
    expect(o.completionRate).toBe(0)
    expect(o.averageDailyPercent).toBe(0)
    expect(Number.isNaN(o.completionRate)).toBe(false)
  })
})

describe('heatmap', () => {
  it('maps percent to intensity levels 0-4', () => {
    const days = [
      { date: 'a', required: 4, completed: 0, percent: 0, focusSeconds: 0 },
      { date: 'b', required: 4, completed: 1, percent: 25, focusSeconds: 0 },
      { date: 'c', required: 4, completed: 2, percent: 50, focusSeconds: 0 },
      { date: 'd', required: 4, completed: 3, percent: 75, focusSeconds: 0 },
      { date: 'e', required: 4, completed: 4, percent: 100, focusSeconds: 0 },
    ]
    const m = heatmapLevels(days)
    expect([m.get('a')!.level, m.get('b')!.level, m.get('c')!.level, m.get('d')!.level, m.get('e')!.level]).toEqual([0, 1, 2, 3, 4])
  })
})

describe('focus breakdown', () => {
  it('totals, averages and longest session exclude cancelled and breaks', () => {
    const acts = [act('s', { category: 'Learning' })]
    const sessions = [f('2026-01-05', 1200, 's'), f('2026-01-06', 2400, 's'), f('2026-01-06', 9999, 's', 'cancelled')]
    const b = focusBreakdown(sessions, acts, '2026-01-01', '2026-01-31')
    expect(b.totalSeconds).toBe(3600)
    expect(b.sessions).toBe(2)
    expect(b.averageSeconds).toBe(1800)
    expect(b.longestSeconds).toBe(2400)
    expect(b.byCategory[0]).toEqual({ category: 'Learning', seconds: 3600 })
  })
})

describe('leaderboard', () => {
  it('ranks by current streak then completion rate', () => {
    const acts = [act('a'), act('b')]
    const comps = [c('a', '2026-01-05'), c('a', '2026-01-06'), c('b', '2026-01-06')]
    const rows = habitLeaderboard(acts, comps, [], [], '2026-01-06')
    expect(rows[0].id).toBe('a')
  })
})

describe('achievements', () => {
  it('unlock based on real completions', () => {
    const acts = [act('a')]
    const comps = [c('a', '2026-01-01')]
    const st = evaluateAchievements({ activities: acts, completions: comps, sessions: [], freezes: [] }, new Set())
    expect(st.find((s) => s.def.id === 'first-completion')!.unlocked).toBe(true)
    expect(st.find((s) => s.def.id === 'completions-100')!.unlocked).toBe(false)
  })

  it('focus-hour achievements use real session totals', () => {
    const sessions = [f('2026-01-05', 50 * 3600)]
    const st = evaluateAchievements({ activities: [], completions: [], sessions, freezes: [] }, new Set())
    expect(st.find((s) => s.def.id === 'focus-50')!.unlocked).toBe(true)
    expect(st.find((s) => s.def.id === 'focus-100')!.unlocked).toBe(false)
  })
})
