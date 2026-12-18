import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { habitLeaderboard } from '@/services/analytics'
import { todayKey } from '@/utils/dates'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { Flame } from 'lucide-react'

/** Top habits by current streak, with real consistency rate. Hidden when there are no habits. */
export function HabitConsistency() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)

  const rows = useMemo(
    () => habitLeaderboard(activities, completions, sessions, freezes, todayKey()).slice(0, 4),
    [activities, completions, sessions, freezes],
  )
  if (rows.length === 0) return null

  return (
    <Card className="p-5">
      <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Habit consistency</p>
      <ul className="space-y-3.5">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate"><span aria-hidden>{r.icon} </span><span className="font-medium">{r.name}</span></span>
              <span className="flex shrink-0 items-center gap-2">
                <GlowBadge tone="orange"><Flame size={11} />{r.current}</GlowBadge>
                <span className="w-10 text-right text-xs tabular-nums text-muted">{r.rate}%</span>
              </span>
            </div>
            <div className="progress-track h-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.rate} aria-label={`${r.name} consistency`}>
              <div className="progress-fill" style={{ width: `${r.rate}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
