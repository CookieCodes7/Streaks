import type { Settings } from '@/types'

export const DEFAULT_SETTINGS: Settings = {
  displayName: '',
  tagline: '',
  avatarColor: 'violet',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  dateFormat: 'dd/MM/yyyy',
  firstDayOfWeek: 1,
  theme: 'dark',
  accent: '#46c987',
  defaultFocusMinutes: 25,
  pomodoro: { workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoTransition: false },
  soundEnabled: true,
  notificationsEnabled: false,
  milestoneAlerts: true,
  focusCompleteAlerts: true,
}
