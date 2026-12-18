import { describe, it, expect } from 'vitest'
import { buildBackup, parseBackup, activityHistoryCsv, BackupError } from '../dataPorter'
import { DEFAULT_SETTINGS } from '@/store/defaults'

const state = {
  activities: [{ id: 'a', name: 'Read, daily', description: '', icon: '📖', color: '#fff', category: 'Learning', type: 'habit' as const,
    reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' as const }, startDate: '2026-01-01', notes: '', createdAt: '', updatedAt: '' }],
  completions: [{ id: 'c1', activityId: 'a', date: '2026-01-02', source: 'manual' as const, createdAt: '', updatedAt: '' }],
  sessions: [], freezes: [], freezeAvailable: 2, achievements: [], settings: DEFAULT_SETTINGS,
}

describe('backup round-trip', () => {
  it('exports then re-imports without loss', () => {
    const json = JSON.stringify(buildBackup(state))
    const back = parseBackup(json)
    expect(back.activities).toHaveLength(1)
    expect(back.completions).toHaveLength(1)
    expect(back.activities[0].name).toBe('Read, daily')
  })

  it('rejects files that are not STREAK backups', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow(BackupError)
    expect(() => parseBackup('not json')).toThrow(BackupError)
  })

  it('rejects backups from a newer schema version', () => {
    const b = { ...buildBackup(state), schemaVersion: 999 }
    expect(() => parseBackup(JSON.stringify(b))).toThrow(/newer version/)
  })

  it('drops completions that reference missing activities', () => {
    const b = buildBackup({ ...state, completions: [...state.completions, { ...state.completions[0], id: 'x', activityId: 'ghost' }] })
    expect(parseBackup(JSON.stringify(b)).completions.map((c) => c.activityId)).toEqual(['a'])
  })
})

describe('csv export', () => {
  it('escapes commas and quotes correctly', () => {
    const csv = activityHistoryCsv(state.activities, state.completions, [])
    expect(csv.split('\n')[0]).toBe('date,type,activity,status,value,focus_seconds,source')
    expect(csv).toContain('"Read, daily"')
  })
})
