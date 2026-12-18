import { useAppStore } from '@/store/useAppStore'
import { newId } from '@/utils/ids'
import type { Activity, Schedule } from '@/types'
import type { ActivityFormValues } from './activityForm.schema'

/** Build a domain Activity from validated form values. */
export function activityFromForm(v: ActivityFormValues, existing?: Activity): Activity {
  const now = new Date().toISOString()
  const schedule: Schedule =
    v.scheduleKind === 'weekdays'
      ? { kind: 'weekdays', days: [...v.weekdays].sort((a, b) => a - b) as Array<0 | 1 | 2 | 3 | 4 | 5 | 6> }
      : v.scheduleKind === 'perWeek'
        ? { kind: 'perWeek', count: v.weeklyCount }
        : { kind: 'daily' }

  return {
    id: existing?.id ?? newId(),
    name: v.name,
    description: v.description,
    icon: v.icon,
    color: v.color,
    category: v.category,
    type: v.type,
    targetValue: v.type === 'measurable' ? v.targetValue : undefined,
    targetUnit: v.type === 'measurable' ? v.targetUnit || undefined : undefined,
    schedule,
    startDate: v.startDate,
    endDate: v.endDate || undefined,
    targetSeconds: v.type === 'timed' && v.targetMinutes ? Math.round(v.targetMinutes * 60) : undefined,
    reminderEnabled: v.reminderEnabled,
    reminderTimes: v.reminderEnabled ? v.reminderTimes : [],
    notes: v.notes,
    archivedAt: existing?.archivedAt,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

export function useActivityActions() {
  const addActivity = useAppStore((s) => s.addActivity)
  const updateActivity = useAppStore((s) => s.updateActivity)
  return {
    create: (v: ActivityFormValues) => addActivity(activityFromForm(v)),
    update: (existing: Activity, v: ActivityFormValues) => updateActivity(existing.id, activityFromForm(v, existing)),
  }
}
