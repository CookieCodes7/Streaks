import { describe, it, expect } from 'vitest'
import type { Activity, Completion } from '@/types'
import { classifyDay } from '../dayStatus'

const act = (id: string, over: Partial<Activity> = {}): Activity => ({
  id, name: id, description: '', icon: '✨', color: '#46c987', category: 'Personal', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-01',
  notes: '', createdAt: '', updatedAt: '', ...over,
})
const c = (activityId: string, date: string): Completion => ({ id: `${activityId}${date}`, activityId, date, source: 'manual', createdAt: '', updatedAt: '' })
const NOW = new Date('2026-01-10T12:00:00')

describe('calendar day classification', () => {
  it('future dates are never classified as missed', () => {
    expect(classifyDay('2026-01-20', [act('a')], [], [], [], NOW).state).toBe('future')
  })
  it('unscheduled days are never missed', () => {
    const a = act('a', { schedule: { kind: 'weekdays', days: [1] } }) // Mondays only; 2026-01-06 is Tuesday
    expect(classifyDay('2026-01-06', [a], [], [], [], NOW).state).toBe('unscheduled')
  })
  it('all done is completed, some done is partial', () => {
    const acts = [act('a'), act('b')]
    expect(classifyDay('2026-01-08', acts, [c('a', '2026-01-08'), c('b', '2026-01-08')], [], [], NOW).state).toBe('completed')
    expect(classifyDay('2026-01-08', acts, [c('a', '2026-01-08')], [], [], NOW).state).toBe('partial')
  })
  it('nothing done on a past scheduled day is missed', () => {
    expect(classifyDay('2026-01-08', [act('a')], [], [], [], NOW).state).toBe('missed')
  })
  it('today with nothing done yet is pending, not missed', () => {
    expect(classifyDay('2026-01-10', [act('a')], [], [], [], NOW).state).toBe('pending')
  })
  it('a fully frozen past day shows as frozen', () => {
    const freeze = [{ id: 'f', activityId: 'a', protectedDate: '2026-01-08', createdAt: '' }]
    expect(classifyDay('2026-01-08', [act('a')], [], [], freeze, NOW).state).toBe('frozen')
  })
  it('a historical correction changes the classification', () => {
    expect(classifyDay('2026-01-08', [act('a')], [], [], [], NOW).state).toBe('missed')
    expect(classifyDay('2026-01-08', [act('a')], [c('a', '2026-01-08')], [], [], NOW).state).toBe('completed')
  })
})
