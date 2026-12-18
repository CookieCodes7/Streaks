import { useState } from 'react'
import { Card } from '@/components/common/Card'
import { FocusRing, formatClock } from './FocusRing'
import { SessionControls } from './SessionControls'
import { TaskPicker } from './TaskPicker'
import { useFocusActions } from './useFocusSession'
import { remainingSeconds, elapsedSeconds } from '@/services/timer'
import type { FocusSession } from '@/types'
import { cn } from '@/lib/cn'

const PRESETS = [15, 25, 45, 60, 90, 120]

interface Props {
  active?: FocusSession
  now: number
  initialTask?: string
}

/** Countdown timer. Logic unchanged; the clock is the hero of the screen. */
export function CountdownPanel({ active, now, initialTask }: Props) {
  const actions = useFocusActions()
  const [minutes, setMinutes] = useState(25)
  const [activityId, setActivityId] = useState<string | undefined>(initialTask)

  const isActive = !!active && active.mode === 'countdown'
  const target = active?.targetSeconds ?? minutes * 60
  const elapsed = active ? elapsedSeconds(active, now) : 0
  const remaining = active ? remainingSeconds(active, now) ?? 0 : target
  const fraction = target > 0 ? elapsed / target : 0
  const live = isActive && active?.status === 'running'

  const start = () => actions.start({ mode: 'countdown', targetSeconds: minutes * 60, activityId })

  return (
    <Card variant="crystal" className="relative overflow-hidden py-10">
      <div className="flex flex-col items-center gap-8">
        <FocusRing fraction={fraction} tone={live ? 'focus' : 'idle'}>
          <p className={cn('font-display text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums transition-colors duration-500 sm:text-[64px]', live && 'text-white')}>
            {formatClock(remaining)}
          </p>
          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
            {active?.status === 'paused' ? 'Paused' : live ? 'In focus' : 'Ready'}
          </p>
        </FocusRing>

        {active ? (
          <p className="text-xs tabular-nums text-muted">
            Target {formatClock(target)} · Elapsed {formatClock(elapsed)}
          </p>
        ) : (
          <div className="w-full max-w-md space-y-5">
            <div>
              <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Duration</p>
              <div className="flex flex-wrap justify-center gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={minutes === p}
                    onClick={() => setMinutes(p)}
                    className={cn(
                      'h-9 min-w-14 rounded-full px-4 text-sm font-medium transition-all duration-200',
                      minutes === p
                        ? 'bg-white/[0.12] text-text ring-1 ring-inset ring-white/25 shadow-[0_0_20px_-6px_rgba(139,124,255,0.6)]'
                        : 'bg-white/[0.03] text-muted ring-1 ring-inset ring-white/[0.06] hover:text-text hover:bg-white/[0.06]',
                    )}
                  >
                    {p >= 60 ? `${p / 60}h` : `${p}m`}
                  </button>
                ))}
              </div>
              <label className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
                Custom
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={minutes}
                  onChange={(e) => setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))}
                  aria-label="Custom minutes"
                  className="field h-9 w-24 px-3 text-center text-sm tabular-nums outline-none"
                />
                min
              </label>
            </div>
            <TaskPicker value={activityId} onChange={setActivityId} />
          </div>
        )}

        <SessionControls
          tone="focus"
          status={!active ? 'idle' : active.status === 'paused' ? 'paused' : 'running'}
          onStart={start}
          onPause={actions.pauseActive}
          onResume={actions.resumeActive}
          onFinish={actions.finishActive}
          onCancel={actions.cancelActive}
        />
      </div>
    </Card>
  )
}
