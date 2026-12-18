import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  Activity, Completion, DateKey, FocusSession, Settings, StreakFreeze, UnlockedAchievement,
} from '@/types'
import { DEFAULT_SETTINGS } from './defaults'
import { migrateState } from './migrations'
import { SCHEMA_VERSION } from '@/lib/schemaVersion'

export interface AppState {
  activities: Activity[]
  completions: Completion[]
  sessions: FocusSession[]
  freezes: StreakFreeze[]
  freezeAvailable: number
  achievements: UnlockedAchievement[]
  settings: Settings

  // activities
  addActivity: (a: Activity) => void
  updateActivity: (id: string, patch: Partial<Activity>) => void
  archiveActivity: (id: string, at: string) => void
  restoreActivity: (id: string) => void
  deleteActivity: (id: string) => void

  // completions (one record per activity per day)
  setCompletion: (c: Completion) => void
  removeCompletion: (activityId: string, date: DateKey) => void

  // focus sessions
  upsertSession: (s: FocusSession) => void
  deleteSession: (id: string) => void

  // streak freezes
  addFreeze: (f: StreakFreeze) => void
  removeFreeze: (id: string) => void
  setFreezeAvailable: (n: number) => void

  // achievements
  unlockAchievement: (id: string, at: string) => void

  // settings
  updateSettings: (patch: Partial<Settings>) => void

  // data management
  replaceAll: (data: Partial<Omit<AppState, 'replaceAll' | keyof Actions>>) => void
  resetAll: () => void
}

type Actions = Pick<AppState,
  'addActivity' | 'updateActivity' | 'archiveActivity' | 'restoreActivity' | 'deleteActivity' |
  'setCompletion' | 'removeCompletion' | 'upsertSession' | 'deleteSession' |
  'addFreeze' | 'removeFreeze' | 'setFreezeAvailable' | 'unlockAchievement' |
  'updateSettings' | 'replaceAll' | 'resetAll'>

const EMPTY_DATA = {
  activities: [] as Activity[],
  completions: [] as Completion[],
  sessions: [] as FocusSession[],
  freezes: [] as StreakFreeze[],
  freezeAvailable: 2,
  achievements: [] as UnlockedAchievement[],
  settings: DEFAULT_SETTINGS,
}

const now = () => new Date().toISOString()

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...EMPTY_DATA,

      addActivity: (a) => set((s) => ({ activities: [...s.activities, a] })),
      updateActivity: (id, patch) =>
        set((s) => ({
          activities: s.activities.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now() } : a)),
        })),
      archiveActivity: (id, at) =>
        set((s) => ({ activities: s.activities.map((a) => (a.id === id ? { ...a, archivedAt: at } : a)) })),
      restoreActivity: (id) =>
        set((s) => ({ activities: s.activities.map((a) => (a.id === id ? { ...a, archivedAt: undefined } : a)) })),
      deleteActivity: (id) =>
        set((s) => ({
          activities: s.activities.filter((a) => a.id !== id),
          completions: s.completions.filter((c) => c.activityId !== id),
          sessions: s.sessions.map((x) => (x.activityId === id ? { ...x, activityId: undefined } : x)),
          freezes: s.freezes.filter((f) => f.activityId !== id),
        })),

      setCompletion: (c) =>
        set((s) => {
          const rest = s.completions.filter((x) => !(x.activityId === c.activityId && x.date === c.date))
          return { completions: [...rest, c] }
        }),
      removeCompletion: (activityId, date) =>
        set((s) => ({
          completions: s.completions.filter((x) => !(x.activityId === activityId && x.date === date)),
        })),

      upsertSession: (sess) =>
        set((s) => ({ sessions: [...s.sessions.filter((x) => x.id !== sess.id), sess] })),
      deleteSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),

      addFreeze: (f) => set((s) => ({ freezes: [...s.freezes, f] })),
      removeFreeze: (id) => set((s) => ({ freezes: s.freezes.filter((f) => f.id !== id) })),
      setFreezeAvailable: (n) => set({ freezeAvailable: Math.max(0, n) }),

      unlockAchievement: (id, at) =>
        set((s) => (s.achievements.some((a) => a.id === id) ? s : { achievements: [...s.achievements, { id, unlockedAt: at }] })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      replaceAll: (data) => set((s) => ({ ...s, ...data })),
      resetAll: () => set({ ...EMPTY_DATA, settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'streak-v2',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted, version) => migrateState(persisted, version) as unknown as AppState,
    },
  ),
)
