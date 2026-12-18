import { useState } from 'react'
import { motion } from 'motion/react'
import { Flame } from 'lucide-react'
import { CompletionCheck } from './CompletionCheck'
import { useAppStore } from '@/store/useAppStore'
import { progressRatio } from '@/utils/progress'
import { makeCompletion } from '@/utils/completions'
import { formatNumber } from '@/utils/format'
import { cn } from '@/lib/cn'
import type { TodayItem } from './useToday'
import type { DateKey } from '@/types'
import { toast } from '@/components/common/Toast'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { Button } from '@/components/common/Button'

/** Daily activity card for plain and measurable habits. Logic unchanged; presentation redesigned. */
export function ActivityRow({ item, date }: { item: TodayItem; date: DateKey }) {
  const { activity, completion, done } = item
  const setCompletion = useAppStore((s) => s.setCompletion)
  const removeCompletion = useAppStore((s) => s.removeCompletion)
  const [draft, setDraft] = useState<string>('')

  const toggle = () => {
    if (done) {
      removeCompletion(activity.id, date)
      toast.success(`Unmarked ${activity.name}`)
      return
    }
    setCompletion(makeCompletion(activity.id, date, {
      value: activity.type === 'measurable' ? activity.targetValue : undefined,
    }))
    toast.success(`${activity.name} complete`)
  }

  const saveProgress = () => {
    const n = Number(draft)
    if (!draft || Number.isNaN(n) || n < 0) return toast.error('Enter a valid number')
    setCompletion(makeCompletion(activity.id, date, { id: completion?.id, value: n, createdAt: completion?.createdAt }))
    setDraft('')
    toast.success(n >= (activity.targetValue ?? 0) ? `${activity.name} complete` : 'Progress saved')
  }

  const ratio = progressRatio(activity, completion)
  const unit = activity.targetUnit ?? ''

  return (
    <motion.li layout className="list-none">
      <Card
        interactive
        className={cn(
          'p-4 sm:p-5',
          done && 'ring-1 ring-inset ring-[#52e6a3]/15 bg-[linear-gradient(120deg,rgba(82,230,163,0.06),transparent_60%)]',
        )}
      >
        <div className="flex items-center gap-4">
          {activity.type === 'habit' ? (
            <CompletionCheck done={done} onToggle={toggle} label={`Mark ${activity.name} ${done ? 'incomplete' : 'complete'}`} />
          ) : (
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.05] text-base ring-1 ring-inset ring-white/[0.08]" aria-hidden>
              {activity.icon}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              {activity.type === 'habit' && <span aria-hidden className="text-sm">{activity.icon}</span>}
              <p className={cn('font-display truncate text-[15px] font-semibold transition-colors', done && 'text-muted line-through decoration-white/25')}>
                {activity.name}
              </p>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted">
              {activity.category}
              {activity.type === 'measurable' && activity.targetValue !== undefined && (
                <>
                  {' · '}
                  <span className="tabular-nums">{formatNumber(completion?.value ?? 0)} / {formatNumber(activity.targetValue)}</span>
                  {unit && ` ${unit}`}
                </>
              )}
            </p>
          </div>

          <GlowBadge tone={item.streak > 0 ? 'orange' : 'cyan'} className="shrink-0">
            <Flame size={12} className={cn(item.streak > 0 && 'animate-flame')} aria-hidden />
            <span title="Current streak">{item.streak}</span>
          </GlowBadge>
        </div>

        {activity.type === 'measurable' && (
          <div className="mt-4 space-y-2.5">
            <div
              className="progress-track h-1.5"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(ratio * 100)}
              aria-label={`${activity.name} progress`}
            >
              <div className="progress-fill" style={{ width: `${ratio * 100}%` }} />
            </div>
            {!done && (
              <form onSubmit={(e) => { e.preventDefault(); saveProgress() }} className="flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder={`Add ${unit || 'value'}`}
                  aria-label="Progress value"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="field h-9 min-w-0 flex-1 px-3 text-sm outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">Save</Button>
              </form>
            )}
          </div>
        )}
      </Card>
    </motion.li>
  )
}
