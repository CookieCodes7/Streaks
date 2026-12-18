import type { Activity, Completion, FocusSession, DateKey, StreakFreeze } from '@/types'
import { isRequiredOn } from '@/utils/schedule'
import { isCompletionDone } from '@/utils/progress'
import { countsAsFocus } from './timer'
import { computeStreakStats } from './streaks'
import { streakFor } from './streakFor'
import { secondsOnDate } from './timedTasks'
import { fromDateKey, shiftDay, toDateKey } from '@/utils/dates'
import { isBefore, startOfWeek, addDays, format, startOfMonth, endOfMonth, getDay } from 'date-fns'

export type Range = 'week' | 'month' | 'year' | 'all'

export interface DayRecord {
  date: DateKey
  required: number
  completed: number
  percent: number
  focusSeconds: number
}

/** Whether a completion for this activity/date is effectively done (handles timed + manual). */
/**
 * Derives completion from the source of truth. Timed activities are judged by
 * accumulated focus seconds (so a target reached through sessions always counts,
 * even without a cached completion row) or by an explicit manual override.
 */
export function isDoneForActivity(a: Activity, c: Completion | undefined, sessions: FocusSession[], date?: DateKey): boolean {
  if (a.type === 'timed') {
    const day = date ?? c?.date
    if (!day) return false
    if (c?.source === 'manual') return true
    const target = a.targetSeconds ?? 0
    return target > 0 && secondsOnDate(sessions, a.id, day) >= target
  }
  if (!c) return false
  return isCompletionDone(a, c)
}

/** Per-day required/completed counts across all active activities. */
export function dayRecords(
  activities: Activity[],
  completions: Completion[],
  sessions: FocusSession[],
  from: DateKey,
  to: DateKey,
): DayRecord[] {
  const out: DayRecord[] = []
  let cursor = from
  while (cursor <= to) {
    let required = 0
    let completed = 0
    for (const a of activities) {
      if (!isRequiredOn(a, cursor)) continue
      required++
      const c = completions.find((x) => x.activityId === a.id && x.date === cursor)
      if (isDoneForActivity(a, c, sessions, cursor)) completed++
    }
    const focusSeconds = sessions
      .filter((s) => s.date === cursor && countsAsFocus(s))
      .reduce((n, s) => n + s.accumulatedSeconds, 0)
    out.push({
      date: cursor,
      required,
      completed,
      percent: required === 0 ? 0 : Math.round((completed / required) * 100),
      focusSeconds,
    })
    cursor = shiftDay(cursor, 1)
  }
  return out
}

/** Resolve a range preset to concrete [from, to] keys. */
export function rangeToDates(range: Range, today: DateKey, firstDayOfWeek: 0 | 1 = 1, earliest?: DateKey): [DateKey, DateKey] {
  const t = fromDateKey(today)
  switch (range) {
    case 'week': {
      const start = startOfWeek(t, { weekStartsOn: firstDayOfWeek })
      return [toDateKey(start), toDateKey(addDays(start, 6))]
    }
    case 'month':
      return [toDateKey(startOfMonth(t)), toDateKey(endOfMonth(t))]
    case 'year':
      return [`${format(t, 'yyyy')}-01-01`, `${format(t, 'yyyy')}-12-31`]
    case 'all':
      return [earliest ?? today, today]
  }
}

export interface Overview {
  requiredTotal: number
  completedTotal: number
  completionRate: number
  focusSeconds: number
  activeDays: number
  averageDailyPercent: number
  bestDay: DayRecord | null
  bestHabit: { name: string; rate: number; id: string } | null
}

export function overview(days: DayRecord[], activities: Activity[], completions: Completion[], sessions: FocusSession[], from: DateKey, to: DateKey): Overview {
  const requiredTotal = days.reduce((n, d) => n + d.required, 0)
  const completedTotal = days.reduce((n, d) => n + d.completed, 0)
  const focusSeconds = days.reduce((n, d) => n + d.focusSeconds, 0)
  const activeDays = days.filter((d) => d.completed > 0 || d.focusSeconds > 0).length
  const withData = days.filter((d) => d.required > 0)
  const averageDailyPercent = withData.length === 0 ? 0 : Math.round(withData.reduce((n, d) => n + d.percent, 0) / withData.length)
  const bestDay = withData.reduce<DayRecord | null>((best, d) => (!best || d.percent > best.percent ? d : best), null)

  let bestHabit: Overview['bestHabit'] = null
  for (const a of activities) {
    const stats = completionStatsInRange(a, completions, sessions, from, to)
    if (stats.scheduled === 0) continue
    if (!bestHabit || stats.rate > bestHabit.rate) bestHabit = { id: a.id, name: a.name, rate: stats.rate }
  }

  return {
    requiredTotal,
    completedTotal,
    completionRate: requiredTotal === 0 ? 0 : Math.round((completedTotal / requiredTotal) * 100),
    focusSeconds,
    activeDays,
    averageDailyPercent,
    bestDay,
    bestHabit,
  }
}

export function completionStatsInRange(a: Activity, completions: Completion[], sessions: FocusSession[], from: DateKey, to: DateKey) {
  let scheduled = 0
  let completed = 0
  let cursor = from
  while (cursor <= to) {
    if (isRequiredOn(a, cursor)) {
      scheduled++
      const c = completions.find((x) => x.activityId === a.id && x.date === cursor)
      if (isDoneForActivity(a, c, sessions, cursor)) completed++
    }
    cursor = shiftDay(cursor, 1)
  }
  return { scheduled, completed, rate: scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100) }
}

export interface LeaderRow {
  id: string
  name: string
  icon: string
  current: number
  longest: number
  rate: number
  completedDays: number
}

export function habitLeaderboard(activities: Activity[], completions: Completion[], sessions: FocusSession[], freezes: StreakFreeze[], today: DateKey): LeaderRow[] {
  return activities
    .filter((a) => !a.archivedAt)
    .map((a) => {
      const st = streakFor(a, completions, sessions, freezes)
      const completedDays = completions.filter((c) => c.activityId === a.id && c.date <= today && isDoneForActivity(a, c, sessions, c.date)).length
      return { id: a.id, name: a.name, icon: a.icon, current: st.current, longest: st.longest, rate: computeStreakStats(a, completions, sessions, freezes).completionRate, completedDays }
    })
    .sort((x, y) => y.current - x.current || y.rate - x.rate)
}

/** Focus totals grouped by activity and by category. */
export function focusBreakdown(sessions: FocusSession[], activities: Activity[], from: DateKey, to: DateKey) {
  const inRange = sessions.filter((s) => s.date >= from && s.date <= to && countsAsFocus(s))
  const byTask = new Map<string, number>()
  const byCategory = new Map<string, number>()
  for (const s of inRange) {
    const key = s.activityId ?? '__none__'
    byTask.set(key, (byTask.get(key) ?? 0) + s.accumulatedSeconds)
    const cat = activities.find((a) => a.id === s.activityId)?.category ?? 'Unassigned'
    byCategory.set(cat, (byCategory.get(cat) ?? 0) + s.accumulatedSeconds)
  }
  const durations = inRange.map((s) => s.accumulatedSeconds)
  return {
    totalSeconds: durations.reduce((a, b) => a + b, 0),
    sessions: inRange.length,
    averageSeconds: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0,
    longestSeconds: durations.length ? Math.max(...durations) : 0,
    byTask: [...byTask.entries()].map(([id, seconds]) => ({ id, name: activities.find((a) => a.id === id)?.name ?? 'Unassigned', seconds })).sort((a, b) => b.seconds - a.seconds),
    byCategory: [...byCategory.entries()].map(([category, seconds]) => ({ category, seconds })).sort((a, b) => b.seconds - a.seconds),
  }
}

/** Heatmap data: date -> intensity 0..4 based on completion percent. */
export function heatmapLevels(days: DayRecord[]): Map<DateKey, { level: number; completed: number; required: number; focusSeconds: number }> {
  const m = new Map<DateKey, { level: number; completed: number; required: number; focusSeconds: number }>()
  for (const d of days) {
    const level = d.required === 0 ? (d.focusSeconds > 0 ? 1 : 0) : d.percent === 0 ? 0 : d.percent < 34 ? 1 : d.percent < 67 ? 2 : d.percent < 100 ? 3 : 4
    m.set(d.date, { level, completed: d.completed, required: d.required, focusSeconds: d.focusSeconds })
  }
  return m
}

export function weekdayIndex(date: DateKey): number {
  return getDay(fromDateKey(date))
}

export { isBefore, format }
