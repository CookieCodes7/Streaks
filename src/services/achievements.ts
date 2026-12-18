import type { Activity, Completion, FocusSession, StreakFreeze } from '@/types'
import { countsAsFocus, focusSecondsOf } from './timer'
import { isDoneForActivity } from './analytics'
import { streakFor } from './streakFor'
import { todayKey } from '@/utils/dates'

export interface AchievementDef {
  id: string
  name: string
  description: string
  icon: string
  /** Returns progress as [current, target]. Unlocked when current >= target. */
  progress: (ctx: AchievementContext) => [number, number]
}

export interface AchievementContext {
  activities: Activity[]
  completions: Completion[]
  sessions: FocusSession[]
  freezes: StreakFreeze[]
}

function totalCompletedActivities(ctx: AchievementContext): number {
  return ctx.activities.reduce((n, a) => n + ctx.completions.filter((c) => c.activityId === a.id && isDoneForActivity(a, c, ctx.sessions, c.date)).length, 0)
}

function bestStreakAcrossHabits(ctx: AchievementContext): number {
  return ctx.activities.reduce((best, a) => Math.max(best, streakFor(a, ctx.completions, ctx.sessions, ctx.freezes).longest), 0)
}

function habitsWithStreak(ctx: AchievementContext, minStreak: number): number {
  return ctx.activities.filter((a) => !a.archivedAt && streakFor(a, ctx.completions, ctx.sessions, ctx.freezes).current >= minStreak).length
}

function focusHours(ctx: AchievementContext): number {
  return focusSecondsOf(ctx.sessions) / 3600
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-completion', name: 'First Step', description: 'Complete your first activity', icon: '🌱', progress: (c) => [Math.min(1, totalCompletedActivities(c)), 1] },
  { id: 'streak-7', name: 'Consistent', description: 'Reach a 7-day streak', icon: '🔥', progress: (c) => [Math.min(7, bestStreakAcrossHabits(c)), 7] },
  { id: 'streak-30', name: 'Unstoppable', description: 'Reach a 30-day streak', icon: '⚡', progress: (c) => [Math.min(30, bestStreakAcrossHabits(c)), 30] },
  { id: 'streak-60', name: 'Relentless', description: 'Reach a 60-day streak', icon: '🏔️', progress: (c) => [Math.min(60, bestStreakAcrossHabits(c)), 60] },
  { id: 'streak-100', name: 'Centurion Streak', description: 'Reach a 100-day streak', icon: '💯', progress: (c) => [Math.min(100, bestStreakAcrossHabits(c)), 100] },
  { id: 'completions-100', name: 'Centurion', description: 'Complete 100 activities', icon: '🏅', progress: (c) => [Math.min(100, totalCompletedActivities(c)), 100] },
  { id: 'focus-50', name: 'Deep Worker', description: 'Accumulate 50 focus hours', icon: '🧠', progress: (c) => [Math.min(50, focusHours(c)), 50] },
  { id: 'focus-100', name: 'Monk Mode', description: 'Accumulate 100 focus hours', icon: '🧘', progress: (c) => [Math.min(100, focusHours(c)), 100] },
  { id: 'multi-habit', name: 'Juggler', description: 'Hold 3 streaks of 3+ days at once', icon: '🎯', progress: (c) => [Math.min(3, habitsWithStreak(c, 3)), 3] },
]

export interface AchievementStatus {
  def: AchievementDef
  current: number
  target: number
  unlocked: boolean
}

export function evaluateAchievements(ctx: AchievementContext, unlockedIds: Set<string>): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => {
    const [current, target] = def.progress(ctx)
    return { def, current, target, unlocked: unlockedIds.has(def.id) || current >= target }
  })
}

export function focusCountFor(sessions: FocusSession[]): number {
  return sessions.filter(countsAsFocus).length
}

export { todayKey }
