import { describe, it, expect } from 'vitest'
import type { Activity, Completion, FocusSession } from '@/types'
import { buildRecords, consistencySummary } from '../records'
import { initialsOf } from '../avatar'

const habit = (over: Partial<Activity> = {}): Activity => ({
  id: 'read', name: 'Read', description: '', icon: '', color: '', category: 'Learning', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-01',
  notes: '', createdAt: '', updatedAt: '', ...over,
})
const c = (activityId: string, date: string): Completion => ({ id: `${activityId}${date}`, activityId, date, source: 'manual', createdAt: '', updatedAt: '' })
const focus = (seconds: number, date: string): FocusSession => ({
  id: `f${date}${seconds}`, mode: 'countdown', phase: 'work', status: 'completed', accumulatedSeconds: seconds,
  startedAt: Date.parse(`${date}T09:00:00`), date, createdAt: '',
})

describe('personal records', () => {
  it('shows no records when there is no data, rather than inventing any', () => {
    expect(buildRecords([], [], [], [], 1)).toEqual([])
  })

  it('reports the most completed habit from real completions', () => {
    const acts = [habit({ id: 'a', name: 'A' }), habit({ id: 'b', name: 'B' })]
    const comps = [c('a', '2026-01-02'), c('a', '2026-01-03'), c('b', '2026-01-02')]
    const rec = buildRecords(acts, comps, [], [], 1).find((r) => r.id === 'most-completed')
    expect(rec?.detail).toBe('A')
    expect(rec?.value).toBe('2 times')
  })

  it('reports the longest single focus session in minutes', () => {
    const rec = buildRecords([], [], [focus(1200, '2026-01-02'), focus(3000, '2026-01-03')], [], 1).find((r) => r.id === 'longest-focus')
    expect(rec?.value).toBe('50 min')
  })

  it('omits the focus record entirely when no focus exists', () => {
    expect(buildRecords([habit()], [c('read', '2026-01-02')], [], [], 1).find((r) => r.id === 'longest-focus')).toBeUndefined()
  })
})

describe('consistency summary', () => {
  it('reports no figures when there is no data', () => {
    const s = consistencySummary([], [], [])
    expect(s.hasData).toBe(false)
    expect(s.overall).toBe(0)
  })
})

describe('avatar initials', () => {
  it('uses first and last initials', () => {
    expect(initialsOf('Ada Lovelace')).toBe('AL')
  })
  it('uses one initial for a single name', () => {
    expect(initialsOf('Sam')).toBe('S')
  })
  it('falls back to a neutral mark when empty', () => {
    expect(initialsOf('   ')).toBe('·')
  })
})
