import { describe, it, expect } from 'vitest'
import { remindersDueAt, hhmm } from '../reminders'
import type { Activity } from '@/types'

const act = (over: Partial<Activity>): Activity => ({
  id: 'a', name: 'Gym', description: '', icon: '', color: '', category: 'Fitness', type: 'habit',
  reminderTimes: ['07:30'], reminderEnabled: true, schedule: { kind: 'daily' }, startDate: '2026-01-01',
  notes: '', createdAt: '', updatedAt: '', ...over,
})

describe('reminders', () => {
  const at = new Date('2026-01-05T07:30:00') // Monday

  it('fires for a required, incomplete habit at its time', () => {
    expect(remindersDueAt([act({})], at, () => false)).toHaveLength(1)
  })

  it('does not fire at other times', () => {
    expect(remindersDueAt([act({})], new Date('2026-01-05T08:00:00'), () => false)).toHaveLength(0)
  })

  it('does not fire when disabled', () => {
    expect(remindersDueAt([act({ reminderEnabled: false })], at, () => false)).toHaveLength(0)
  })

  it('does not fire once completed today', () => {
    expect(remindersDueAt([act({})], at, () => true)).toHaveLength(0)
  })

  it('respects weekday schedules', () => {
    const weekdayOnly = act({ schedule: { kind: 'weekdays', days: [2, 4] } }) // Tue, Thu
    expect(remindersDueAt([weekdayOnly], at, () => false)).toHaveLength(0) // Monday
  })

  it('supports multiple reminder times', () => {
    const multi = act({ reminderTimes: ['07:30', '20:00'] })
    expect(remindersDueAt([multi], new Date('2026-01-05T20:00:00'), () => false)).toHaveLength(1)
  })

  it('formats local HH:MM', () => {
    expect(hhmm(new Date('2026-01-05T07:05:00'))).toBe('07:05')
  })
})
