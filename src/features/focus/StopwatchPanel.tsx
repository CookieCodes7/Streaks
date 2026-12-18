import { useState } from 'react'
import { Card } from '@/components/common/Card'
import { FocusRing, formatClock } from './FocusRing'
import { SessionControls } from './SessionControls'
import { TaskPicker } from './TaskPicker'
import { useFocusActions } from './useFocusSession'
import { elapsedSeconds } from '@/services/timer'
import type { FocusSession } from '@/types'
import { cn } from '@/lib/cn'

interface Props {
  active?: FocusSession
  now: number
  initialTask?: string
}

/** Stopwatch. Logic unchanged; the ring completes a full turn each hour. */
export function StopwatchPanel({ active, now, initialTask }: Props) {
  const actions = useFocusActions()
  const [activityId, setActivityId] = useState<string | undefined>(initialTask)
  const isMine = !!active && active.mode === 'stopwatch'
  const elapsed = isMine && active ? elapsedSeconds(active, now) : 0
  const live = isMine && active?.status === 'running'

  return (
    <Card variant="crystal" className="relative overflow-hidden py-10">
      <div className="flex flex-col items-center gap-8">
        <FocusRing fraction={(elapsed % 3600) / 3600} tone={live ? 'focus' : 'idle'}>
          <p className={cn('font-display text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums transition-colors duration-500 sm:text-[64px]', live && 'text-white')}>
            {formatClock(elapsed)}
          </p>
          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
            {active?.status === 'paused' && isMine ? 'Paused' : live ? 'Tracking' : 'Ready'}
          </p>
        </FocusRing>

        {!active && (
          <div className="w-full max-w-md">
            <TaskPicker value={activityId} onChange={setActivityId} />
          </div>
        )}

        <SessionControls
          tone="focus"
          status={!isMine ? 'idle' : active!.status === 'paused' ? 'paused' : 'running'}
          onStart={() => actions.start({ mode: 'stopwatch', activityId })}
          onPause={actions.pauseActive}
          onResume={actions.resumeActive}
          onFinish={actions.finishActive}
          onCancel={actions.cancelActive}
          disableStart={!!active}
        />
      </div>
    </Card>
  )
}
