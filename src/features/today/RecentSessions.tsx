import { useMemo } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { countsAsFocus } from '@/services/timer'
import { formatClock } from '@/features/focus/FocusRing'
import { Card } from '@/components/common/Card'

/** Latest completed focus sessions for the selected day. Cancelled and break sessions are excluded. */
export function RecentSessions({ date }: { date: string }) {
  const sessions = useAppStore((s) => s.sessions)
  const activities = useAppStore((s) => s.activities)
  const rows = useMemo(
    () => sessions
      .filter((s) => s.date === date && countsAsFocus(s))
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, 5),
    [sessions, date],
  )
  if (rows.length === 0) return null
  const nameOf = (id?: string) => activities.find((a) => a.id === id)?.name ?? 'Unassigned focus'

  return (
    <Card className="p-5">
      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Recent focus</p>
      <ul className="divide-y divide-white/[0.06]">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{nameOf(r.activityId)}</p>
              <p className="text-xs tabular-nums text-muted">{new Date(r.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <span className="font-display shrink-0 text-sm font-semibold tabular-nums text-[#43d9d0]">{formatClock(r.accumulatedSeconds)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
