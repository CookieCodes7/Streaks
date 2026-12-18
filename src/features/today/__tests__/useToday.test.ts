import { describe, it, expect } from 'vitest'
import type { Activity, Completion } from '@/types'
import { buildDaySummary } from '../useToday'

const act = (id: string, over: Partial<Activity> = {}): Activity => ({
  id, name: id, description: '', icon: '✨', color: '#46c987', category: 'Personal',
  type: 'habit', reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-01', notes: '',
  createdAt: '', updatedAt: '', ...over,
})
const c = (activityId: string, date: string, value?: number): Completion => ({
  id: `${activityId}-${date}`, activityId, date, value, source: 'manual', createdAt: '', updatedAt: '',
})
const now = new Date('2026-01-05T12:00:00')

describe('buildDaySummary', () => {
  it('counts only activities required on the selected date', () => {
    const acts = [act('a'), act('b', { schedule: { kind: 'weekdays', days: [6] } })] // b = Saturday only
    const s = buildDaySummary(acts, [], '2026-01-05', now) // Monday
    expect(s.total).toBe(1)
  })

  it('computes percentage from actual completions', () => {
    const acts = [act('a'), act('b'), act('c'), act('d')]
    const s = buildDaySummary(acts, [c('a', '2026-01-05'), c('b', '2026-01-05')], '2026-01-05', now)
    expect(s.completed).toBe(2)
    expect(s.remaining).toBe(2)
    expect(s.percent).toBe(50)
  })

  it('measurable activities are done only at target', () => {
    const acts = [act('steps', { type: 'measurable', targetValue: 10000, targetUnit: 'steps' })]
    const partial = buildDaySummary(acts, [c('steps', '2026-01-05', 8500)], '2026-01-05', now)
    const full = buildDaySummary(acts, [c('steps', '2026-01-05', 10000)], '2026-01-05', now)
    expect(partial.completed).toBe(0)
    expect(full.completed).toBe(1)
  })

  it('archived activities are excluded', () => {
    const acts = [act('a', { archivedAt: '2026-01-02T00:00:00Z' })]
    expect(buildDaySummary(acts, [], '2026-01-05', now).total).toBe(0)
  })

  it('reports 0% for a day with nothing scheduled, without dividing by zero', () => {
    const s = buildDaySummary([], [], '2026-01-05', now)
    expect(s.percent).toBe(0)
    expect(s.total).toBe(0)
  })
})
