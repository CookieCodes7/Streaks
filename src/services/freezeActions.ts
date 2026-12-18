import { useAppStore } from '@/store/useAppStore'
import { newId } from '@/utils/ids'
import { isFutureDate } from '@/utils/dates'
import { isRequiredOn } from '@/utils/schedule'
import { toast } from '@/components/common/Toast'
import type { DateKey } from '@/types'

export const MAX_FREEZES = 2

/**
 * Manually spend one freeze to protect a missed scheduled day.
 * Rules: past or today only, scheduled for that activity, not already done,
 * not already protected, and the inventory must have a freeze left.
 */
export function spendFreeze(activityId: string, date: DateKey): boolean {
  const s = useAppStore.getState()
  const activity = s.activities.find((a) => a.id === activityId)
  if (!activity) return toast.error('Habit not found'), false
  if (isFutureDate(date)) return toast.error('You can only freeze a past day'), false
  if (!isRequiredOn(activity, date)) return toast.error('That day is not scheduled'), false
  if (s.completions.some((c) => c.activityId === activityId && c.date === date)) {
    return toast.error('That day is already complete'), false
  }
  if (s.freezes.some((f) => f.activityId === activityId && f.protectedDate === date)) {
    return toast.error('That day is already frozen'), false
  }
  if (s.freezeAvailable <= 0) return toast.error('No freezes left'), false

  s.addFreeze({ id: newId(), activityId, protectedDate: date, createdAt: new Date().toISOString() })
  s.setFreezeAvailable(s.freezeAvailable - 1)
  toast.success('Streak protected for that day')
  return true
}

/** Give back a freeze by removing a freeze record (e.g. mistake). */
export function undoFreeze(freezeId: string): void {
  const s = useAppStore.getState()
  if (!s.freezes.some((f) => f.id === freezeId)) return
  s.removeFreeze(freezeId)
  s.setFreezeAvailable(Math.min(MAX_FREEZES, s.freezeAvailable + 1))
  toast.success('Freeze returned')
}
