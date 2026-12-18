/** ISO calendar date, YYYY-MM-DD, in the user's local timezone. */
export type DateKey = string

/** 0 = Sunday ... 6 = Saturday (date-fns convention). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: Weekday[] }
  | { kind: 'perWeek'; count: number }

/**
 * - habit: one-tap completion.
 * - measurable: numeric progress toward targetValue (steps, pages, litres).
 * - timed: accumulates focus-session minutes toward targetSeconds.
 */
export type ActivityType = 'habit' | 'measurable' | 'timed'

export interface Activity {
  id: string
  name: string
  description: string
  icon: string
  color: string
  category: string
  type: ActivityType
  targetValue?: number
  targetUnit?: string
  /** Daily time target for timed activities, in seconds. */
  targetSeconds?: number
  schedule: Schedule
  startDate: DateKey
  endDate?: DateKey
  reminderTimes: string[]
  reminderEnabled: boolean
  notes: string
  archivedAt?: string
  createdAt: string
  updatedAt: string
}

export type CompletionSource = 'manual' | 'timer' | 'progress'

export interface Completion {
  id: string
  activityId: string
  date: DateKey
  /** Recorded progress for measurable habits. */
  value?: number
  /** Seconds accumulated for timed activities. Derived from sessions, cached here. */
  seconds?: number
  source: CompletionSource
  createdAt: string
  updatedAt: string
}

export type TimerMode = 'countdown' | 'stopwatch' | 'pomodoro'
export type SessionPhase = 'work' | 'shortBreak' | 'longBreak'
export type SessionStatus = 'running' | 'paused' | 'completed' | 'cancelled'

export interface FocusSession {
  id: string
  activityId?: string
  mode: TimerMode
  phase: SessionPhase
  status: SessionStatus
  /** Unix ms when the currently-running segment began. Undefined when paused/finished. */
  segmentStartedAt?: number
  /** Seconds banked from segments already closed (pauses). */
  accumulatedSeconds: number
  /** Countdown or pomodoro work target in seconds. Undefined for stopwatch. */
  targetSeconds?: number
  startedAt: number
  endedAt?: number
  /** Pomodoro bookkeeping. */
  pomodoroIndex?: number
  date: DateKey
  createdAt: string
}

export interface PomodoroConfig {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  longBreakEvery: number
  autoTransition: boolean
}

export interface Settings {
  displayName: string
  /** Short personal line shown under the name. */
  tagline: string
  /** Avatar colour key, one of AVATAR_COLOURS. */
  avatarColor: string
  /** Optional uploaded avatar as a compressed data URL. Stored locally only. */
  avatarImage?: string
  /** ISO timestamp of when this profile was first created on this device. Set once, never invented. */
  createdAt?: string
  timezone: string
  dateFormat: 'dd/MM/yyyy' | 'MM/dd/yyyy' | 'yyyy-MM-dd'
  firstDayOfWeek: 0 | 1
  theme: 'dark' | 'light' | 'system'
  accent: string
  defaultFocusMinutes: number
  pomodoro: PomodoroConfig
  soundEnabled: boolean
  notificationsEnabled: boolean
  milestoneAlerts: boolean
  focusCompleteAlerts: boolean
}

export interface StreakFreeze {
  id: string
  activityId: string
  protectedDate: DateKey
  createdAt: string
}

export interface FreezeInventory {
  /** Freezes available to spend. */
  available: number
}

export interface UnlockedAchievement {
  id: string
  unlockedAt: string
}
