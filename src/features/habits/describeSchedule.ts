import type { Schedule } from '@/types'
import { WEEKDAY_LABELS } from './activityForm.schema'

export function describeSchedule(s: Schedule): string {
  if (s.kind === 'daily') return 'Every day'
  if (s.kind === 'weekdays') {
    if (s.days.length === 5 && [1, 2, 3, 4, 5].every((d) => s.days.includes(d as never))) return 'Weekdays'
    return s.days.map((d) => WEEKDAY_LABELS[d]).join(', ')
  }
  return `${s.count}× per week`
}
