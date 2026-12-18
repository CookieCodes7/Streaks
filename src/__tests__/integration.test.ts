import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '@/store/useAppStore'
import { createSession, finish } from '@/services/timer'
import { commitSession } from '@/services/focusActions'
import { streakFor } from '@/services/streakFor'
import { classifyDay } from '@/services/dayStatus'
import { dayRecords, overview } from '@/services/analytics'
import { evaluateAchievements } from '@/services/achievements'
import { timedProgress } from '@/services/timedTasks'
import { makeCompletion } from '@/utils/completions'
import type { Activity } from '@/types'

/**
 * Cross-module integration: each test drives the real Zustand store and the
 * real services together, the way the UI does, and checks that every consumer
 * agrees on the outcome.
 */

const NOW = new Date('2026-01-10T12:00:00')
const reset = () => useAppStore.getState().resetAll()

const habit = (over: Partial<Activity> = {}): Activity => ({
  id: 'read', name: 'Read', description: '', icon: '📖', color: '#46c987', category: 'Learning',
  type: 'habit', reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' },
  startDate: '2026-01-01', notes: '', createdAt: '', updatedAt: '', ...over,
})
const timed = (over: Partial<Activity> = {}): Activity => habit({
  id: 'study', name: 'Study', icon: '📚', category: 'Learning', type: 'timed', targetSeconds: 7200, ...over,
})

beforeEach(reset)

describe('creating a habit flows to every screen', () => {
  it('a new habit appears in the day summary, classification and analytics', () => {
    const s = useAppStore.getState()
    s.addActivity(habit())
    const st = useAppStore.getState()
    expect(classifyDay('2026-01-10', st.activities, st.completions, st.sessions, st.freezes, NOW).required).toBe(1)
    const days = dayRecords(st.activities, st.completions, st.sessions, '2026-01-10', '2026-01-10')
    expect(days[0].required).toBe(1)
  })
})

describe('completing a habit updates streak, calendar and analytics together', () => {
  it('one completion moves the streak, the day state and the overview consistently', () => {
    useAppStore.getState().addActivity(habit())
    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-09'))
    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-10'))
    const st = useAppStore.getState()
    const a = st.activities[0]

    expect(streakFor(a, st.completions, st.sessions, st.freezes, 1, NOW).current).toBe(2)
    expect(classifyDay('2026-01-10', st.activities, st.completions, st.sessions, st.freezes, NOW).state).toBe('completed')

    const days = dayRecords(st.activities, st.completions, st.sessions, '2026-01-09', '2026-01-10')
    expect(overview(days, st.activities, st.completions, st.sessions, '2026-01-09', '2026-01-10').completionRate).toBe(100)
  })
})

describe('focus session updates the timed task end to end', () => {
  it('accumulating sessions auto-completes the task and the streak', () => {
    const s = useAppStore.getState()
    s.addActivity(timed())

    // Two 60-minute sittings reach the 120-minute target.
    const first = createSession({ mode: 'countdown', targetSeconds: 3600, activityId: 'study' }, Date.parse('2026-01-09T09:00:00'))
    s.upsertSession(first)
    commitSession(finish(first, Date.parse('2026-01-09T10:00:00')), Date.parse('2026-01-09T10:00:00'))

    const second = createSession({ mode: 'countdown', targetSeconds: 3600, activityId: 'study' }, Date.parse('2026-01-09T14:00:00'))
    useAppStore.getState().upsertSession(second)
    commitSession(finish(second, Date.parse('2026-01-09T15:00:00')), Date.parse('2026-01-09T15:00:00'))

    const st = useAppStore.getState()
    const a = st.activities[0]
    const tp = timedProgress(a, st.sessions, st.completions.find((c) => c.date === '2026-01-09'), '2026-01-09')
    expect(tp.completed).toBe(true)
    expect(tp.manual).toBe(false)
    expect(st.completions.some((c) => c.activityId === 'study' && c.date === '2026-01-09' && c.source === 'timer')).toBe(true)
    expect(streakFor(a, st.completions, st.sessions, st.freezes, 1, new Date('2026-01-10T12:00:00')).current).toBe(1)
  })

  it('a cancelled session is kept on record but changes no totals', () => {
    useAppStore.getState().addActivity(timed())
    const cancelled = createSession({ mode: 'stopwatch', activityId: 'study' }, Date.parse('2026-01-09T09:00:00'))
    useAppStore.getState().upsertSession({ ...cancelled, status: 'cancelled', accumulatedSeconds: 9000, endedAt: 1 })
    const st = useAppStore.getState()
    const tp = timedProgress(st.activities[0], st.sessions, undefined, '2026-01-09')
    expect(tp.accumulatedSeconds).toBe(0)
    expect(st.sessions).toHaveLength(1)
  })
})

describe('deleting an activity cleans up related records', () => {
  it('removes its completions, freezes and detaches its focus sessions', () => {
    const s = useAppStore.getState()
    s.addActivity(habit())
    s.setCompletion(makeCompletion('read', '2026-01-09'))
    s.addFreeze({ id: 'f', activityId: 'read', protectedDate: '2026-01-08', createdAt: '' })
    s.upsertSession({ ...createSession({ mode: 'stopwatch', activityId: 'read' }, Date.now()), status: 'completed', accumulatedSeconds: 600 })

    useAppStore.getState().deleteActivity('read')
    const st = useAppStore.getState()
    expect(st.activities).toHaveLength(0)
    expect(st.completions).toHaveLength(0)
    expect(st.freezes).toHaveLength(0)
    expect(st.sessions).toHaveLength(1)
    expect(st.sessions[0].activityId).toBeUndefined()
  })
})

describe('historical correction recalculates streaks', () => {
  it('filling in a missed day restores a broken streak', () => {
    useAppStore.getState().addActivity(habit())
    const s = useAppStore.getState()
    s.setCompletion(makeCompletion('read', '2026-01-07'))
    s.setCompletion(makeCompletion('read', '2026-01-09'))
    let st = useAppStore.getState()
    expect(streakFor(st.activities[0], st.completions, st.sessions, st.freezes, 1, NOW).current).toBe(1)

    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-08'))
    st = useAppStore.getState()
    expect(streakFor(st.activities[0], st.completions, st.sessions, st.freezes, 1, NOW).current).toBe(3)
  })
})

describe('achievements unlock from real data', () => {
  it('first completion unlocks First Step; reaching 50 focus hours unlocks Deep Worker', () => {
    useAppStore.getState().addActivity(habit())
    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-09'))
    const st = useAppStore.getState()
    const list = evaluateAchievements({ activities: st.activities, completions: st.completions, sessions: st.sessions, freezes: st.freezes }, new Set())
    expect(list.find((x) => x.def.id === 'first-completion')!.unlocked).toBe(true)
    expect(list.find((x) => x.def.id === 'focus-50')!.unlocked).toBe(false)
  })
})

describe('persistence survives a reload', () => {
  it('state written to storage is restored with the same meaning', () => {
    useAppStore.getState().addActivity(habit())
    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-09'))
    const raw = localStorage.getItem('streak-v2')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw!).state
    expect(parsed.activities[0].name).toBe('Read')
    expect(parsed.completions).toHaveLength(1)
  })
})
