import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { CountdownPanel } from '@/features/focus/CountdownPanel'
import { StopwatchPanel } from '@/features/focus/StopwatchPanel'
import { PomodoroPanel } from '@/features/focus/PomodoroPanel'
import { SessionHistory } from '@/features/focus/SessionHistory'
import { useActiveSession } from '@/features/focus/useFocusSession'
import { useTicker } from '@/features/focus/useTicker'
import { useAppStore } from '@/store/useAppStore'
import { focusSecondsOf } from '@/services/timer'
import { formatClock } from '@/features/focus/FocusRing'
import { SectionHeader } from '@/components/common/SectionHeader'
import { todayKey } from '@/utils/dates'
import { cn } from '@/lib/cn'

type Mode = 'countdown' | 'stopwatch' | 'pomodoro'
const MODES: Array<[Mode, string]> = [['countdown', 'Countdown'], ['stopwatch', 'Stopwatch'], ['pomodoro', 'Pomodoro']]

/** Focus: the timer is the hero. History sits below, quiet and compact. */
export default function FocusPage() {
  const [params] = useSearchParams()
  const taskFromLink = params.get('task') ?? undefined
  const [mode, setMode] = useState<Mode>('countdown')
  const active = useActiveSession()
  const sessions = useAppStore((s) => s.sessions)
  const now = useTicker(!!active)

  const todaySeconds = focusSecondsOf(sessions.filter((s) => s.date === todayKey()))
  const lockedMode = active?.mode

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Deep work</p>
          <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Focus</h1>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Today</p>
          <p className="font-display text-2xl font-semibold tabular-nums text-[#43d9d0]">{formatClock(todaySeconds)}</p>
        </div>
      </header>

      <div className="glass mb-8 grid grid-cols-3 gap-1 rounded-[18px] p-1.5" role="tablist" aria-label="Timer mode">
        {MODES.map(([k, label]) => {
          const disabled = !!lockedMode && lockedMode !== k
          const on = mode === k
          return (
            <button
              key={k}
              role="tab"
              aria-selected={on}
              disabled={disabled}
              onClick={() => setMode(k)}
              className={cn(
                'relative h-10 rounded-[13px] text-sm font-medium transition-colors disabled:opacity-40',
                on ? 'text-text' : 'text-muted hover:text-text',
              )}
            >
              {on && (
                <motion.span
                  layoutId="focus-mode"
                  className="absolute inset-0 rounded-[13px] bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_24px_-8px_rgba(139,124,255,0.6)]"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                />
              )}
              <span className="relative">{label}</span>
            </button>
          )
        })}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          {mode === 'countdown' && <CountdownPanel active={active} now={now} initialTask={taskFromLink} />}
          {mode === 'stopwatch' && <StopwatchPanel active={active} now={now} initialTask={taskFromLink} />}
          {mode === 'pomodoro' && <PomodoroPanel active={active} now={now} initialTask={taskFromLink} />}
        </div>
        <div>
          <SectionHeader kicker="Log" title="Recent sessions" />
          <SessionHistory />
        </div>
      </div>
    </>
  )
}
