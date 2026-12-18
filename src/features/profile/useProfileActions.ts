import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { toast } from '@/components/common/Toast'

/**
 * Stamps createdAt once, from the earliest real record on this device.
 * Never invents a date: with no records yet, the profile simply has no join date.
 */
export function useStampJoinDate() {
  const createdAt = useAppStore((s) => s.settings.createdAt)
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const updateSettings = useAppStore((s) => s.updateSettings)

  useEffect(() => {
    if (createdAt) return
    const stamps: string[] = [
      ...activities.map((a) => a.createdAt),
      ...completions.map((c) => c.createdAt),
      ...sessions.map((s) => s.createdAt),
    ].filter(Boolean).sort()
    if (stamps.length) updateSettings({ createdAt: stamps[0] })
  }, [createdAt, activities, completions, sessions, updateSettings])
}

export function useProfileEditor() {
  const updateSettings = useAppStore((s) => s.updateSettings)
  return {
    save: (patch: { displayName: string; tagline: string; avatarColor: string; avatarImage?: string | null }) => {
      const next: Record<string, unknown> = {
        displayName: patch.displayName.trim().slice(0, 40),
        tagline: patch.tagline.trim().slice(0, 80),
        avatarColor: patch.avatarColor,
      }
      if (patch.avatarImage === null) next.avatarImage = undefined
      else if (patch.avatarImage) next.avatarImage = patch.avatarImage
      updateSettings(next)
      toast.success('Profile updated')
    },
  }
}
