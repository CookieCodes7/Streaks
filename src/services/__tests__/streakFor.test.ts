import { describe, it, expect } from 'vitest'
import type { Activity, Completion } from '@/types'
import { streakFor } from '../streakFor'

const base = (over: Partial<Activity>): Activity => ({
  id: 'x', name: '', description: '', icon: '', color: '', category: '', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-05',
  notes: '', createdAt: '', updatedAt: '', ...over,
})
const c = (id: string, date: string): Completion => ({ id: date, activityId: id, date, source: 'manual', createdAt: '', updatedAt: '' })

describe('streakFor routing', () => {
  it('daily schedule uses the daily engine', () => {
    const a = base({ id: 'd' })
    const r = streakFor(a, [c('d', '2026-01-05'), c('d', '2026-01-06')], [], [], 1, new Date('2026-01-06T12:00:00'))
    expect(r.current).toBe(2)
  })

  it('perWeek schedule uses the weekly engine, not the daily one', () => {
    // 3 completions in one week would be a broken daily run (missing days), but a valid weekly run.
    const a = base({ id: 'w', schedule: { kind: 'perWeek', count: 3 } })
    const cs = [c('w', '2026-01-05'), c('w', '2026-01-06'), c('w', '2026-01-07')]
    const r = streakFor(a, cs, [], [], 1, new Date('2026-01-12T12:00:00'))
    expect(r.current).toBe(1)
  })
})
