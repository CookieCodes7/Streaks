import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { activityFormSchema, CATEGORIES, WEEKDAY_LABELS, type ActivityFormValues } from './activityForm.schema'
import type { Activity } from '@/types'
import { Button } from '@/components/common/Button'
import { cn } from '@/lib/cn'
import { todayKey } from '@/utils/dates'

const ICONS = ['✨', '📖', '🏃', '💪', '🧘', '💧', '💻', '🎯', '🎓', '🌱', '🛌', '🥗']
const COLORS = ['#46c987', '#4aa3ff', '#f2b84b', '#f0616d', '#b78bff', '#ff8a5c']

interface Props {
  initial?: Activity
  onSubmit: (v: ActivityFormValues) => void
  onCancel: () => void
}

function toFormValues(a?: Activity): ActivityFormValues {
  return {
    name: a?.name ?? '',
    description: a?.description ?? '',
    icon: a?.icon ?? '✨',
    color: a?.color ?? '#46c987',
    category: a?.category ?? 'Personal',
    type: a?.type ?? 'habit',
    targetValue: a?.targetValue,
    targetUnit: a?.targetUnit ?? '',
    targetMinutes: a?.targetSeconds ? a.targetSeconds / 60 : undefined,
    scheduleKind: a?.schedule.kind === 'weekdays' ? 'weekdays' : a?.schedule.kind === 'perWeek' ? 'perWeek' : 'daily',
    weeklyCount: a?.schedule.kind === 'perWeek' ? a.schedule.count : 3,
    weekdays: a?.schedule.kind === 'weekdays' ? a.schedule.days : [1, 2, 3, 4, 5],
    startDate: a?.startDate ?? todayKey(),
    endDate: a?.endDate ?? '',
    reminderEnabled: a?.reminderEnabled ?? false,
    reminderTimes: a?.reminderTimes?.length ? a.reminderTimes : ['09:00'],
    notes: a?.notes ?? '',
  }
}

const label = 'mb-1.5 block text-[11px] font-medium uppercase tracking-[0.12em] text-muted'
const input = 'field h-10 w-full px-3.5 text-sm outline-none'
const errorText = 'mt-1.5 text-xs text-[#ffb1b7]'

export function ActivityForm({ initial, onSubmit, onCancel }: Props) {
  const {
    register, handleSubmit, control, watch, setValue,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: toFormValues(initial),
  })

  const type = watch('type')
  const reminderEnabled = watch('reminderEnabled')
  const reminderTimes = watch('reminderTimes')
  const scheduleKind = watch('scheduleKind')
  const weekdays = watch('weekdays')
  const icon = watch('icon')
  const color = watch('color')

  const toggleDay = (d: number) => {
    const next = weekdays.includes(d) ? weekdays.filter((x) => x !== d) : [...weekdays, d]
    setValue('weekdays', next, { shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div>
        <label className={label} htmlFor="name">Name</label>
        <input id="name" className={input} placeholder="e.g. Read 20 pages" {...register('name')} />
        {errors.name && <p className={errorText}>{errors.name.message}</p>}
      </div>

      <div>
        <span className={label}>Icon</span>
        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {ICONS.map((e) => (
                <button
                  type="button" key={e} aria-label={`Icon ${e}`} aria-pressed={icon === e}
                  onClick={() => field.onChange(e)}
                  className={cn('h-10 w-10 rounded-[12px] bg-white/[0.04] text-base ring-1 ring-inset ring-white/[0.08] transition-all hover:bg-white/[0.08]', icon === e && 'bg-white/[0.12] ring-2 ring-[#52e6a3] shadow-[0_0_16px_-4px_rgba(82,230,163,0.6)]')}
                >{e}</button>
              ))}
            </div>
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="category">Category</label>
          <select id="category" className={input} {...register('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <span className={label}>Colour</span>
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <div className="flex gap-2 h-10 items-center">
                {COLORS.map((c) => (
                  <button
                    type="button" key={c} aria-label={`Colour ${c}`} aria-pressed={color === c}
                    onClick={() => field.onChange(c)}
                    className={cn('h-6 w-6 rounded-full', color === c && 'ring-2 ring-offset-2 ring-offset-card ring-text')}
                    style={{ background: c }}
                  />
                ))}
              </div>
            )}
          />
        </div>
      </div>

      <div>
        <span className={label}>Type</span>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['habit', 'Simple habit', 'Tick off once a day'],
            ['measurable', 'Measurable', 'Track a number'],
            ['timed', 'Timed', 'Accumulate minutes'],
          ] as const).map(([value, title, hint]) => (
            <label key={value} className={cn('cursor-pointer rounded-[16px] p-3 transition-all ring-1 ring-inset', type === value ? 'bg-white/[0.08] ring-[#52e6a3]/60 shadow-[0_0_20px_-8px_rgba(82,230,163,0.6)]' : 'bg-white/[0.03] ring-white/[0.08] hover:bg-white/[0.05]')}>
              <input type="radio" value={value} className="sr-only" {...register('type')} />
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs text-muted">{hint}</p>
            </label>
          ))}
        </div>
      </div>

      {type === 'measurable' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="targetValue">Target</label>
            <input id="targetValue" type="number" inputMode="decimal" className={input} placeholder="10000"
              {...register('targetValue', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} />
            {errors.targetValue && <p className={errorText}>{errors.targetValue.message}</p>}
          </div>
          <div>
            <label className={label} htmlFor="targetUnit">Unit</label>
            <input id="targetUnit" className={input} placeholder="steps, pages…" {...register('targetUnit')} />
          </div>
        </div>
      )}

      {type === 'timed' && (
        <div>
          <label className={label} htmlFor="targetMinutes">Daily target (minutes)</label>
          <input id="targetMinutes" type="number" inputMode="decimal" className={input} placeholder="120"
            {...register('targetMinutes', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} />
          {errors.targetMinutes && <p className={errorText}>{errors.targetMinutes.message}</p>}
          <p className="mt-1.5 text-xs text-muted">Sessions add up. 2 hours can be 3 separate sittings.</p>
        </div>
      )}

      <div>
        <span className={label}>Schedule</span>
        <div className="grid grid-cols-3 gap-2 mb-3">
          {([['daily', 'Every day'], ['weekdays', 'Selected days'], ['perWeek', 'X per week']] as const).map(([v, t]) => (
            <label key={v} className={cn('cursor-pointer rounded-[14px] py-2.5 text-center text-sm transition-all ring-1 ring-inset', scheduleKind === v ? 'bg-white/[0.08] ring-[#52e6a3]/60 text-text' : 'bg-white/[0.03] ring-white/[0.08] text-muted hover:text-text')}>
              <input type="radio" value={v} className="sr-only" {...register('scheduleKind')} />
              {t}
            </label>
          ))}
        </div>
        {scheduleKind === 'weekdays' && (
          <div className="flex gap-1.5 justify-between">
            {WEEKDAY_LABELS.map((w, i) => (
              <button type="button" key={w} aria-pressed={weekdays.includes(i)} onClick={() => toggleDay(i)}
                className={cn('btn-crystal flex-1 h-9 rounded-[12px] text-xs font-semibold', weekdays.includes(i) ? 'btn-primary' : 'bg-white/[0.04] text-muted ring-1 ring-inset ring-white/[0.08] hover:text-text')}>
                {w}
              </button>
            ))}
          </div>
        )}
        {scheduleKind === 'perWeek' && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <input type="number" min={1} max={7} aria-label="Days per week" className={cn(input, 'w-20')}
              {...register('weeklyCount', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} />
            <span>days a week, any days</span>
          </div>
        )}
        {errors.weekdays && <p className={errorText}>{errors.weekdays.message as string}</p>}
        {errors.weeklyCount && <p className={errorText}>{errors.weeklyCount.message as string}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="startDate">Start date</label>
          <input id="startDate" type="date" className={input} {...register('startDate')} />
          {errors.startDate && <p className={errorText}>{errors.startDate.message}</p>}
        </div>
        <div>
          <label className={label} htmlFor="endDate">End date (optional)</label>
          <input id="endDate" type="date" className={input} {...register('endDate')} />
          {errors.endDate && <p className={errorText}>{errors.endDate.message}</p>}
        </div>
      </div>

      <div className="space-y-3">
        <label className="glass-standard field flex h-10 cursor-pointer items-center justify-between rounded-[14px] px-3.5 text-sm">
          <span>Reminders</span>
          <input type="checkbox" className="h-4 w-4 accent-[#46c987]" {...register('reminderEnabled')} />
        </label>
        {reminderEnabled && (
          <div className="space-y-2">
            {reminderTimes.map((_, i) => (
              <div key={i} className="flex gap-2">
                <input type="time" aria-label={`Reminder ${i + 1} time`} className={input}
                  {...register(`reminderTimes.${i}` as const)} />
                <button type="button" aria-label={`Remove reminder ${i + 1}`}
                  onClick={() => setValue('reminderTimes', reminderTimes.filter((__, j) => j !== i), { shouldValidate: true })}
                  className="btn-crystal btn-secondary h-10 px-3 text-sm text-muted hover:text-[#ffb1b7]">Remove</button>
              </div>
            ))}
            {reminderTimes.length < 5 && (
              <button type="button" onClick={() => setValue('reminderTimes', [...reminderTimes, '09:00'])}
                className="text-sm font-medium text-[#52e6a3] transition-opacity hover:opacity-80">+ Add reminder</button>
            )}
          </div>
        )}
      </div>

      <div>
        <label className={label} htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" rows={2} className={cn(input, 'h-auto py-2')} {...register('notes')} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>{initial ? 'Save changes' : 'Create habit'}</Button>
      </div>
    </form>
  )
}
