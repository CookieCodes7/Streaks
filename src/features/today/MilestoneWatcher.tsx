import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { milestonesCrossed } from '@/services/streaks'
import { streakFor } from '@/services/streakFor'
import { toast } from '@/components/common/Toast'
import { notify } from '@/services/alerts'

/**
 * Watches every habit's current streak and announces milestones once each.
 * The set of already-announced milestones is persisted in achievements so a
 * reload never repeats a celebration.
 */
export function MilestoneWatcher() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const settings = useAppStore((s) => s.settings)
  const unlockAchievement = useAppStore((s) => s.unlockAchievement)
  const seen = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    for (const a of activities) {
      if (a.archivedAt) continue
      const current = streakFor(a, completions, sessions, freezes, settings.firstDayOfWeek).current
      const prev = seen.current.get(a.id)
      seen.current.set(a.id, current)
      if (prev === undefined) continue // first observation on load: don't celebrate old streaks
      for (const m of milestonesCrossed(prev, current)) {
        const key = `milestone-${a.id}-${m}`
        if (useAppStore.getState().achievements.some((x) => x.id === key)) continue
        unlockAchievement(key, new Date().toISOString())
        if (settings.milestoneAlerts) {
          toast.success(`${a.name}: ${m}-day streak!`)
          notify('Streak milestone', `${a.name} reached ${m} days`, settings.notificationsEnabled)
        }
      }
    }
  }, [activities, completions, sessions, freezes, settings, unlockAchievement])

  return null
}
