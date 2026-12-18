import { z } from 'zod'

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date')
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

export const activityFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(60, 'Keep it under 60 characters'),
    description: z.string().max(240),
    icon: z.string().min(1).max(4),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    category: z.string().min(1, 'Choose a category'),
    type: z.enum(['habit', 'measurable', 'timed']),
    targetValue: z.number().positive('Target must be greater than 0').optional(),
    targetUnit: z.string().max(20).optional(),
    targetMinutes: z.number().positive('Duration must be greater than 0').optional(),
    scheduleKind: z.enum(['daily', 'weekdays', 'perWeek']),
    weeklyCount: z.number().int().min(1, 'At least 1').max(7, 'At most 7'),
    weekdays: z.array(z.number().int().min(0).max(6)),
    startDate: dateKey,
    endDate: dateKey.optional().or(z.literal('')),
    reminderEnabled: z.boolean(),
    reminderTimes: z.array(hhmm).max(5, 'Up to 5 reminders'),
    notes: z.string().max(500),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'measurable' && v.targetValue === undefined) {
      ctx.addIssue({ code: 'custom', path: ['targetValue'], message: 'Set a target for measurable habits' })
    }
    if (v.type === 'timed' && (v.targetMinutes === undefined)) {
      ctx.addIssue({ code: 'custom', path: ['targetMinutes'], message: 'Set a daily time target' })
    }
    if (v.scheduleKind === 'perWeek' && (v.weeklyCount === undefined || Number.isNaN(v.weeklyCount))) {
      ctx.addIssue({ code: 'custom', path: ['weeklyCount'], message: 'Choose how many days a week' })
    }
    if (v.scheduleKind === 'weekdays' && v.weekdays.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['weekdays'], message: 'Pick at least one day' })
    }
    if (v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be after start date' })
    }
  })

export type ActivityFormValues = z.infer<typeof activityFormSchema>

export const CATEGORIES = ['Health', 'Fitness', 'Learning', 'Productivity', 'Personal', 'Lifestyle', 'Other'] as const
export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
