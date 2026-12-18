import { useState } from 'react'
import { Card } from '@/components/common/Card'
import { FocusRing, formatClock } from './FocusRing'
import { SessionControls } from './SessionControls'
import { TaskPicker } from './TaskPicker'
import { useFocusActions } from './useFocusSession'
import { useAppStore } from '@/store/useAppStore'
import { remainingSeconds, elapsedSeconds, nextPomodoroAfterWork, createSession } from '@/services/timer'
import { commitSession } from '@/services/focusActions'
import { playChime, notify } from '@/services/alerts'
import { toast } from '@/components/common/Toast'
import { Button } from '@/components/common/Button'
import { GlowBadge } from '@/components/common/GlowBadge'
import type { FocusSession, PomodoroConfig } from '@/types'
import { todayKey } from '@/utils/dates'
import { cn } from '@/lib/cn'

const PRESETS: Array<[string, Pick<PomodoroConfig, 'workMinutes' | 'shortBreakMinutes' | 'longBreakMinutes'>]> = [
  ['25 / 5', { workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 }],
  ['50 / 10', { workMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20 }],
  ['90 / 15', { workMinutes: 90, shortBreakMinutes: 15, longBreakMinutes: 30 }],
]

interface Props {
  active?: FocusSession
  now: number
  initialTask?: string
}

/** Pomodoro. Logic unchanged; work and break states each get their own accent. */
export function PomodoroPanel({ active, now, initialTask }: Props) {
  const actions = useFocusActions()
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const sessions = useAppStore((s) => s.sessions)
  const upsertSession = useAppStore((s) => s.upsertSession)
  const cfg = settings.pomodoro
  const [activityId, setActivityId] = useState<string | undefined>(initialTask)

  const isMine = !!active && active.mode === 'pomodoro'
  const onBreak = isMine && active!.phase !== 'work'
  const live = isMine && active!.status === 'running'
  const phaseLabel = !isMine ? 'Ready' : active!.phase === 'work' ? 'Focus' : active!.phase === 'longBreak' ? 'Long break' : 'Short break'
  const remaining = isMine && active ? remainingSeconds(active, now) ?? 0 : cfg.workMinutes * 60
  const total = isMine && active?.targetSeconds ? active.targetSeconds : cfg.workMinutes * 60
  const elapsed = isMine && active ? elapsedSeconds(active, now) : 0
  const todayBlocks = sessions.filter((s) => s.mode === 'pomodoro' && s.phase === 'work' && s.status === 'completed' && s.date === todayKey()).length

  const setPreset = (p: (typeof PRESETS)[number][1]) => updateSettings({ pomodoro: { ...cfg, ...p } })
  const startWork = () => actions.start({ mode: 'pomodoro', phase: 'work', targetSeconds: cfg.workMinutes * 60, activityId, pomodoroIndex: todayBlocks })

  const transitionAfter = (finished: FocusSession) => {
    const saved = commitSession(finished)
    if (saved.phase === 'work') {
      const completedBlocks = todayBlocks + 1
      const step = nextPomodoroAfterWork(completedBlocks, cfg)
      const brk = createSession({ mode: 'pomodoro', phase: step.phase, targetSeconds: step.seconds, pomodoroIndex: step.pomodoroIndex })
      if (cfg.autoTransition) upsertSession(brk)
      playChime(settings.soundEnabled)
      notify('Focus block complete', `Time for a ${step.phase === 'longBreak' ? 'long' : 'short'} break`, settings.notificationsEnabled)
      toast.success('Work block saved')
    } else {
      playChime(settings.soundEnabled)
      notify('Break over', 'Ready for the next focus block', settings.notificationsEnabled)
      toast.success('Break finished')
    }
  }

  const skipBreak = () => { if (active) commitSession(active) }
  const extendBreak = () => {
    if (!active || active.phase === 'work') return
    upsertSession({ ...active, targetSeconds: (active.targetSeconds ?? 0) + 5 * 60 })
    toast.success('Break extended by 5 min')
  }

  const tone = onBreak ? 'break' : 'idle'
  const ringTone = onBreak ? 'break' : live ? 'focus' : 'idle'

  return (
    <Card variant="crystal" className="relative overflow-hidden py-10">
      <div className="flex flex-col items-center gap-7">
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Pomodoro preset">
          {PRESETS.map(([label, p]) => {
            const on = cfg.workMinutes === p.workMinutes
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setPreset(p)}
                className={cn(
                  'h-8 rounded-full px-3.5 text-xs font-medium transition-all',
                  on ? 'bg-white/[0.12] text-text ring-1 ring-inset ring-white/25' : 'bg-white/[0.03] text-muted ring-1 ring-inset ring-white/[0.06] hover:text-text',
                )}
              >
                {label}
              </button>
            )
          })}
        </div>

        <FocusRing fraction={total > 0 ? 1 - remaining / total : 0} tone={ringTone} size={250}>
          <p className="font-display text-[52px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[60px]">{formatClock(remaining)}</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className={cn('text-[11px] font-medium uppercase tracking-[0.18em]', tone === 'break' ? 'text-[#ffb86b]' : 'text-muted')}>{phaseLabel}</span>
            <GlowBadge tone={onBreak ? 'orange' : 'violet'}>{todayBlocks} today</GlowBadge>
          </div>
        </FocusRing>

        {!active && (
          <div className="w-full max-w-md">
            <TaskPicker value={activityId} onChange={setActivityId} />
          </div>
        )}

        <SessionControls
          tone={onBreak ? 'primary' : 'focus'}
          status={!isMine ? 'idle' : active!.status === 'paused' ? 'paused' : 'running'}
          onStart={startWork}
          onPause={actions.pauseActive}
          onResume={actions.resumeActive}
          onFinish={() => (active ? transitionAfter(active) : undefined)}
          onCancel={actions.cancelActive}
          disableStart={!!active && !isMine}
        />

        {onBreak && (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={skipBreak}>Skip break</Button>
            <Button variant="secondary" size="sm" onClick={extendBreak}>+5 min</Button>
          </div>
        )}
        <p className="sr-only" aria-live="polite">{live || elapsed > 0 ? `${Math.floor(elapsed / 60)} minutes elapsed` : ''}</p>
      </div>
    </Card>
  )
}
