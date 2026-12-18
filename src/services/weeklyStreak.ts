import type { Activity, Completion, FocusSession, DateKey, StreakFreeze } from '@/types'
import { shiftDay, todayKey } from '@/utils/dates'
import { isWithinWindow } from '@/utils/schedule'
import { format, startOfWeek } from 'date-fns'
import { fromDateKey } from '@/utils/dates'
import { isDoneForActivity } from './analytics'

/** Start of the user's week containing `date`, as YYYY-MM-DD. */
export function weekKey(date: DateKey, firstDayOfWeek: 0 | 1): DateKey {
  return format(startOfWeek(fromDateKey(date), { weekStartsOn: firstDayOfWeek }), 'yyyy-MM-dd')
}

function weekBounds(weekStart: DateKey): [DateKey, DateKey] {
  return [weekStart, shiftDay(weekStart, 6)]
}

export interface WeeklyStreak {
  current: number
  longest: number
  currentWeekDone: number
  target: number
}

/**
 * Streak in whole weeks for an activity with schedule.kind === 'perWeek'.
 * A completed week (count >= target) extends the run. A finished week below
 * target resets it. The in-progress week never breaks the run.
 */
export function perWeekStreak(
  a: Activity,
  completions: Completion[],
  sessions: FocusSession[],
  freezes: StreakFreeze[],
  firstDayOfWeek: 0 | 1,
  now: Date = new Date(),
): WeeklyStreak {
  if (a.schedule.kind !== 'perWeek') return { current: 0, longest: 0, currentWeekDone: 0, target: 0 }
  const target = a.schedule.count
  const today = todayKey(now)
  const thisWeek = weekKey(today, firstDayOfWeek)

  const doneCount = (wkStart: DateKey): number => {
    const [from, to] = weekBounds(wkStart)
    let n = 0
    for (let d = from; d <= to; d = shiftDay(d, 1)) {
      if (d > today || !isWithinWindow(a, d)) continue
      const c = completions.find((x) => x.activityId === a.id && x.date === d)
      if (isDoneForActivity(a, c, sessions, d)) n++
    }
    return n
  }

  // Walk weeks from the week containing startDate up to the current week.
  let wk = weekKey(a.startDate, firstDayOfWeek)
  let run = 0
  let longest = 0
  while (wk < thisWeek) {
    const frozenThisWeek = freezes.some((f) => f.activityId === a.id && f.protectedDate >= wk && f.protectedDate <= shiftDay(wk, 6))
    if (doneCount(wk) >= target || frozenThisWeek) {
      run += 1
      if (run > longest) longest = run
    } else {
      run = 0
    }
    wk = shiftDay(wk, 7)
  }
  const currentWeekDone = doneCount(thisWeek)
  if (currentWeekDone >= target) {
    run += 1
    if (run > longest) longest = run
  }
  return { current: run, longest, currentWeekDone, target }
}
