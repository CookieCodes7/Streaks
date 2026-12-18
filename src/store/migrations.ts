import type { Activity, Completion, Settings } from '@/types'
import { DEFAULT_SETTINGS } from './defaults'

/**
 * Migrates persisted state from older schema versions. Never discards user data:
 * unknown fields are preserved, missing fields receive safe defaults.
 */
export function migrateState(persisted: unknown, fromVersion: number) {
  const s = (persisted ?? {}) as Record<string, unknown>
  let activities = (Array.isArray(s.activities) ? s.activities : []) as Array<Record<string, unknown>>
  const completions = (Array.isArray(s.completions) ? s.completions : []) as Array<Record<string, unknown>>

  if (fromVersion < 2) {
    activities = activities.map((a) => ({
      ...a,
      reminderTimes: Array.isArray(a.reminderTimes)
        ? a.reminderTimes
        : typeof a.reminderTime === 'string' && a.reminderTime ? [a.reminderTime] : [],
      reminderEnabled: typeof a.reminderEnabled === 'boolean' ? a.reminderEnabled : Boolean(a.reminderTime),
      notes: typeof a.notes === 'string' ? a.notes : '',
      description: typeof a.description === 'string' ? a.description : '',
    }))
  }

  const cleanCompletions = completions.map((c) => ({
    ...c,
    source: c.source ?? 'manual',
    updatedAt: c.updatedAt ?? c.createdAt ?? new Date(0).toISOString(),
  }))

  return {
    activities: activities as unknown as Activity[],
    completions: cleanCompletions as unknown as Completion[],
    sessions: Array.isArray(s.sessions) ? s.sessions : [],
    freezes: Array.isArray(s.freezes) ? s.freezes : [],
    freezeAvailable: typeof s.freezeAvailable === 'number' ? s.freezeAvailable : 2,
    achievements: Array.isArray(s.achievements) ? s.achievements : [],
    settings: { ...DEFAULT_SETTINGS, ...((s.settings as Partial<Settings>) ?? {}) },
  }
}
