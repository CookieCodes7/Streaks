import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '@/store/useAppStore'
import { spendFreeze, undoFreeze } from '../freezeActions'
import { computeStreakStats } from '../streaks'
import type { Activity } from '@/types'

const habit: Activity = {
  id: 'h', name: 'Gym', description: '', icon: '🏋️', color: '#fff', category: 'Fitness', type: 'habit',
  reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' }, startDate: '2026-01-01',
  notes: '', createdAt: '', updatedAt: '',
}

beforeEach(() => {
  useAppStore.getState().resetAll()
  useAppStore.getState().addActivity(habit)
  useAppStore.getState().setFreezeAvailable(2)
})

describe('streak freezes', () => {
  it('spends one freeze and protects a missed past day', () => {
    expect(spendFreeze('h', '2026-01-03')).toBe(true)
    expect(useAppStore.getState().freezeAvailable).toBe(1)
    expect(useAppStore.getState().freezes).toHaveLength(1)
  })

  it('a protected missed day does not break the streak', () => {
    const s = useAppStore.getState()
    s.setCompletion({ id: '1', activityId: 'h', date: '2026-01-01', source: 'manual', createdAt: '', updatedAt: '' })
    s.setCompletion({ id: '2', activityId: 'h', date: '2026-01-02', source: 'manual', createdAt: '', updatedAt: '' })
    spendFreeze('h', '2026-01-03')
    s.setCompletion({ id: '3', activityId: 'h', date: '2026-01-04', source: 'manual', createdAt: '', updatedAt: '' })
    const st = computeStreakStats(habit, useAppStore.getState().completions, [], useAppStore.getState().freezes, new Date('2026-01-04T12:00:00'))
    expect(st.current).toBe(3)
    expect(st.missedScheduled).toBe(0)
    expect(st.frozenDates).toEqual(['2026-01-03'])
  })

  it('cannot freeze a future day', () => {
    expect(spendFreeze('h', '2099-01-01')).toBe(false)
    expect(useAppStore.getState().freezeAvailable).toBe(2)
  })

  it('cannot freeze an already completed day', () => {
    useAppStore.getState().setCompletion({ id: 'c', activityId: 'h', date: '2026-01-03', source: 'manual', createdAt: '', updatedAt: '' })
    expect(spendFreeze('h', '2026-01-03')).toBe(false)
  })

  it('cannot spend more freezes than the inventory', () => {
    spendFreeze('h', '2026-01-01')
    spendFreeze('h', '2026-01-02')
    expect(spendFreeze('h', '2026-01-03')).toBe(false)
    expect(useAppStore.getState().freezeAvailable).toBe(0)
  })

  it('cannot freeze the same day twice', () => {
    spendFreeze('h', '2026-01-03')
    expect(spendFreeze('h', '2026-01-03')).toBe(false)
    expect(useAppStore.getState().freezeAvailable).toBe(1)
  })

  it('undoing a freeze returns it to the inventory', () => {
    spendFreeze('h', '2026-01-03')
    const id = useAppStore.getState().freezes[0].id
    undoFreeze(id)
    expect(useAppStore.getState().freezeAvailable).toBe(2)
    expect(useAppStore.getState().freezes).toHaveLength(0)
  })
})
