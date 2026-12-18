import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { streakFor } from '@/services/streakFor'

/** Highest current streak across active habits. Shared by the sidebar and Today. */
export function useBestStreak(): { best: number; activeStreaks: number } {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)
  return useMemo(() => {
    let best = 0
    let activeStreaks = 0
    for (const a of activities) {
      if (a.archivedAt) continue
      const cur = streakFor(a, completions, sessions, freezes, firstDay).current
      if (cur > best) best = cur
      if (cur > 0) activeStreaks++
    }
    return { best, activeStreaks }
  }, [activities, completions, sessions, freezes, firstDay])
}
