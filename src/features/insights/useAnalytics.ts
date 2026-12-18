import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { dayRecords, overview, rangeToDates, habitLeaderboard, focusBreakdown, type Range } from '@/services/analytics'
import { todayKey } from '@/utils/dates'

/** All analytics for one range, derived from the single shared store. */
export function useInsights(range: Range) {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)

  return useMemo(() => {
    const today = todayKey()
    const earliest = [
      ...activities.map((a) => a.startDate),
      ...sessions.map((s) => s.date),
    ].sort()[0] ?? today
    const [from, to] = rangeToDates(range, today, firstDay, earliest)
    const days = dayRecords(activities, completions, sessions, from, to)
    return {
      from,
      to,
      days,
      overview: overview(days, activities, completions, sessions, from, to),
      focus: focusBreakdown(sessions, activities, from, to),
      leaderboard: habitLeaderboard(activities, completions, sessions, freezes, today),
    }
  }, [activities, completions, sessions, freezes, range, firstDay])
}
