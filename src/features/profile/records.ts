import type { Activity, Completion, FocusSession, StreakFreeze } from '@/types'
import { countsAsFocus } from '@/services/timer'
import { isDoneForActivity, dayRecords, overview } from '@/services/analytics'
import { streakFor } from '@/services/streakFor'
import { todayKey, shiftDay, fromDateKey } from '@/utils/dates'
import { format } from 'date-fns'

export interface Record {
  id: string
  label: string
  value: string
  detail: string
  tone: 'emerald' | 'violet' | 'cyan' | 'blue' | 'orange'
}

/**
 * Personal records derived only from stored data. Each record is included
 * only when the underlying data exists, so nothing is fabricated.
 */
export function buildRecords(
  activities: Activity[],
  completions: Completion[],
  sessions: FocusSession[],
  freezes: StreakFreeze[],
  firstDay: 0 | 1,
): Record[] {
  const out: Record[] = []
  const today = todayKey()
  const active = activities.filter((a) => !a.archivedAt)

  // Longest streak across habits
  let longest = { name: '', value: 0 }
  for (const a of active) {
    const r = streakFor(a, completions, sessions, freezes, firstDay)
    if (r.longest > longest.value) longest = { name: a.name, value: r.longest }
  }
  if (longest.value > 0) out.push({ id: 'longest-streak', label: 'Longest streak', value: `${longest.value} days`, detail: longest.name, tone: 'orange' })

  // Most completed habit
  const counts = active.map((a) => ({
    name: a.name,
    n: completions.filter((c) => c.activityId === a.id && c.date <= today && isDoneForActivity(a, c, sessions, c.date)).length,
  })).filter((x) => x.n > 0).sort((x, y) => y.n - x.n)
  if (counts[0]) out.push({ id: 'most-completed', label: 'Most completed', value: `${counts[0].n} times`, detail: counts[0].name, tone: 'emerald' })

  // Longest single focus session
  const focused = sessions.filter(countsAsFocus)
  if (focused.length) {
    const best = focused.reduce((m, s) => (s.accumulatedSeconds > m.accumulatedSeconds ? s : m))
    const mins = Math.round(best.accumulatedSeconds / 60)
    out.push({ id: 'longest-focus', label: 'Longest focus session', value: `${mins} min`, detail: format(new Date(best.startedAt), 'd MMM yyyy'), tone: 'cyan' })
  }

  // Most productive day (by completion percent, requiring at least one required item)
  const [from] = [active.length ? earliestDate(active, sessions) : today]
  if (from && from <= today) {
    const days = dayRecords(active, completions, sessions, from, today)
    const best = days.filter((d) => d.required > 0).reduce<typeof days[number] | null>((m, d) => (!m || d.percent > m.percent || (d.percent === m.percent && d.completed > m.completed) ? d : m), null)
    if (best && best.percent > 0) {
      out.push({ id: 'best-day', label: 'Most productive day', value: `${best.percent}%`, detail: format(fromDateKey(best.date), 'EEEE d MMM yyyy'), tone: 'violet' })
    }
  }

  // Highest weekly completion rate (completed/required in calendar weeks)
  if (active.length && from) {
    const days = dayRecords(active, completions, sessions, from, today)
    const weeks = new Map<string, { c: number; r: number }>()
    for (const d of days) {
      if (!d.required) continue
      const dt = fromDateKey(d.date)
      const start = shiftDay(d.date, -((dt.getDay() + 6) % 7))
      const w = weeks.get(start) ?? { c: 0, r: 0 }
      w.c += d.completed
      w.r += d.required
      weeks.set(start, w)
    }
    const ranked = [...weeks.entries()].filter(([, v]) => v.r >= 3).map(([k, v]) => ({ k, pct: Math.round((v.c / v.r) * 100) }))
    const top = ranked.sort((a, b) => b.pct - a.pct)[0]
    if (top) out.push({ id: 'best-week', label: 'Best week', value: `${top.pct}%`, detail: `Week of ${format(fromDateKey(top.k), 'd MMM yyyy')}`, tone: 'blue' })
  }

  // Total focus time (only if any)
  const totalFocus = focused.reduce((n, s) => n + s.accumulatedSeconds, 0)
  if (totalFocus > 0) out.push({ id: 'total-focus', label: 'Total focus', value: `${(totalFocus / 3600).toFixed(1)} h`, detail: `${focused.length} sessions`, tone: 'cyan' })

  return out
}

function earliestDate(activities: Activity[], sessions: FocusSession[]): string | undefined {
  return [...activities.map((a) => a.startDate), ...sessions.map((s) => s.date)].sort()[0]
}

/** Overall and weekly/monthly consistency, all from dayRecords. */
/** Weekly and monthly figures are rolling windows (last 7 and last 30 days), not calendar weeks. */
export function consistencySummary(
  activities: Activity[],
  completions: Completion[],
  sessions: FocusSession[],
) {
  const today = todayKey()
  const active = activities.filter((a) => !a.archivedAt)
  const start = earliestDate(active, sessions) ?? today
  const all = dayRecords(active, completions, sessions, start <= today ? start : today, today)
  const week = dayRecords(active, completions, sessions, shiftDay(today, -6), today)
  const month = dayRecords(active, completions, sessions, shiftDay(today, -29), today)
  return {
    overall: overview(all, active, completions, sessions, start <= today ? start : today, today).completionRate,
    weekly: overview(week, active, completions, sessions, shiftDay(today, -6), today).completionRate,
    monthly: overview(month, active, completions, sessions, shiftDay(today, -29), today).completionRate,
    hasData: all.some((d) => d.required > 0),
    hasFocus: sessions.some(countsAsFocus),
  }
}
