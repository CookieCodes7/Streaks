import type { Activity, Completion, FocusSession, StreakFreeze } from '@/types'
import { computeStreakStats, type StreakStats } from './streaks'
import { perWeekStreak } from './weeklyStreak'

/**
 * Single entry point for "what is this activity's streak?".
 * Routes per-week schedules to the weekly engine and everything else to the
 * daily engine, so every screen agrees on the number.
 */
export function streakFor(
  a: Activity,
  completions: Completion[],
  sessions: FocusSession[],
  freezes: StreakFreeze[],
  firstDayOfWeek: 0 | 1 = 1,
  now: Date = new Date(),
): { current: number; longest: number } {
  if (a.schedule.kind === 'perWeek') {
    const w = perWeekStreak(a, completions, sessions, freezes, firstDayOfWeek, now)
    return { current: w.current, longest: w.longest }
  }
  const s: StreakStats = computeStreakStats(a, completions, sessions, freezes, now)
  return { current: s.current, longest: s.longest }
}
