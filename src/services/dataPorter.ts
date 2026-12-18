import type { Activity, Completion, FocusSession, Settings, StreakFreeze, UnlockedAchievement } from '@/types'
import { migrateState } from '@/store/migrations'
import { SCHEMA_VERSION } from '@/lib/schemaVersion'

export interface BackupFile {
  app: 'streak'
  schemaVersion: number
  exportedAt: string
  data: {
    activities: Activity[]
    completions: Completion[]
    sessions: FocusSession[]
    freezes: StreakFreeze[]
    freezeAvailable: number
    achievements: UnlockedAchievement[]
    settings: Settings
  }
}

export function buildBackup(state: {
  activities: Activity[]; completions: Completion[]; sessions: FocusSession[]; freezes: StreakFreeze[]
  freezeAvailable: number; achievements: UnlockedAchievement[]; settings: Settings
}): BackupFile {
  return {
    app: 'streak',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      activities: state.activities,
      completions: state.completions,
      sessions: state.sessions,
      freezes: state.freezes,
      freezeAvailable: state.freezeAvailable,
      achievements: state.achievements,
      settings: state.settings,
    },
  }
}

export class BackupError extends Error {}

/** Validate and normalise an imported JSON backup. Throws BackupError with a readable message. */
export function parseBackup(raw: string): ReturnType<typeof migrateState> {
  let json: unknown
  try { json = JSON.parse(raw) } catch { throw new BackupError('That file is not valid JSON.') }
  if (!json || typeof json !== 'object') throw new BackupError('Backup is empty or malformed.')
  const obj = json as Record<string, unknown>
  if (obj.app !== 'streak') throw new BackupError('This file was not exported from STREAK.')
  const data = obj.data as Record<string, unknown> | undefined
  if (!data || !Array.isArray(data.activities) || !Array.isArray(data.completions)) {
    throw new BackupError('Backup is missing activities or completions.')
  }
  const from = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1
  if (from > SCHEMA_VERSION) throw new BackupError('This backup is from a newer version of STREAK.')
  const migrated = migrateState(data, from)
  // Drop records that cannot belong to a valid activity, rather than importing corruption.
  const ids = new Set(migrated.activities.map((a) => a.id))
  migrated.completions = migrated.completions.filter((c) => ids.has(c.activityId))
  migrated.sessions = migrated.sessions.map((s) => s as FocusSession)
  return migrated
}

/** Activity history as flat CSV: one row per completion or focus session. */
export function activityHistoryCsv(activities: Activity[], completions: Completion[], sessions: FocusSession[]): string {
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const name = (id?: string) => activities.find((a) => a.id === id)?.name ?? ''
  const header = ['date', 'type', 'activity', 'status', 'value', 'focus_seconds', 'source']
  const rows: Array<Array<string | number>> = []
  for (const c of completions) {
    rows.push([c.date, 'completion', name(c.activityId), 'done', c.value ?? '', c.seconds ?? '', c.source])
  }
  for (const s of sessions) {
    rows.push([s.date, `focus_${s.mode}`, name(s.activityId), s.status, '', Math.round(s.accumulatedSeconds), s.phase])
  }
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  return [header, ...rows].map((r) => r.map(esc).join(',')).join('\n')
}

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
