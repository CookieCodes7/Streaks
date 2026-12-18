import { useMemo, useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Field'
import { EmptyState } from '@/components/common/EmptyState'
import { formatClock } from './FocusRing'
import { countsAsFocus } from '@/services/timer'
import { todayKey, shiftDay } from '@/utils/dates'
import type { FocusSession } from '@/types'
import { History } from 'lucide-react'
import { cn } from '@/lib/cn'

type Range = 'today' | 'yesterday' | '7d' | '30d' | 'custom'
const RANGES: Array<[Range, string]> = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['custom', 'Custom']]

export function rangeBounds(range: Range, from: string, to: string, today = todayKey()): [string, string] {
  switch (range) {
    case 'today': return [today, today]
    case 'yesterday': { const y = shiftDay(today, -1); return [y, y] }
    case '7d': return [shiftDay(today, -6), today]
    case '30d': return [shiftDay(today, -29), today]
    case 'custom': return [from || today, to || today]
  }
}

export function SessionHistory() {
  const sessions = useAppStore((s) => s.sessions)
  const activities = useAppStore((s) => s.activities)
  const deleteSession = useAppStore((s) => s.deleteSession)
  const [range, setRange] = useState<Range>('7d')
  const [from, setFrom] = useState(shiftDay(todayKey(), -6))
  const [to, setTo] = useState(todayKey())
  const [openId, setOpenId] = useState<string | null>(null)

  const [start, end] = rangeBounds(range, from, to)
  const rows = useMemo(
    () => sessions
      .filter((s) => s.date >= start && s.date <= end && s.status !== 'running' && s.status !== 'paused')
      .sort((a, b) => b.startedAt - a.startedAt),
    [sessions, start, end],
  )
  const nameOf = (id?: string) => activities.find((a) => a.id === id)?.name ?? 'Unassigned'
  const open = rows.find((r) => r.id === openId)

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter sessions">
        {RANGES.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)}
            className={cn('h-8 rounded-full px-3 text-xs font-medium transition-all', range === k ? 'bg-white/[0.12] text-text ring-1 ring-inset ring-white/25' : 'bg-white/[0.03] text-muted ring-1 ring-inset ring-white/[0.06] hover:text-text')}>
            {label}
          </button>
        ))}
      </div>
      {range === 'custom' && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState icon={<History size={20} aria-hidden />} title="No sessions in this range"
          description="Start a focus session and it will appear here once finished." />
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {rows.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => setOpenId(openId === r.id ? null : r.id)} className="w-full flex items-center justify-between gap-3 py-3 text-left">
                <span className="min-w-0">
                  <span className="font-display block truncate text-sm font-semibold">{nameOf(r.activityId)}</span>
                  <span className="block text-xs text-muted">{r.date} · {new Date(r.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {modeLabel(r)}</span>
                </span>
                <span className="text-right shrink-0">
                  <span className="font-display block text-sm font-semibold tabular-nums">{formatClock(r.accumulatedSeconds)}</span>
                  <span className={cn('text-[11px]', countsAsFocus(r) ? 'text-[#52e6a3]' : 'text-muted')}>{statusLabel(r)}</span>
                </span>
              </button>
              {openId === r.id && (
                <div className="pb-3 text-xs text-muted grid grid-cols-2 gap-y-1">
                  <span>Started</span><span className="text-text">{new Date(r.startedAt).toLocaleString()}</span>
                  <span>Ended</span><span className="text-text">{r.endedAt ? new Date(r.endedAt).toLocaleString() : '—'}</span>
                  <span>Target</span><span className="text-text">{r.targetSeconds ? formatClock(r.targetSeconds) : 'Open-ended'}</span>
                  <span>Counts as focus</span><span className="text-text">{countsAsFocus(r) ? 'Yes' : 'No'}</span>
                  <div className="col-span-2 mt-2">
                    <Button variant="danger" size="sm" onClick={() => deleteSession(r.id)}>Delete this record</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && <span className="sr-only">Selected session {open.id}</span>}
    </Card>
  )
}

function modeLabel(s: FocusSession) {
  if (s.mode === 'pomodoro') return s.phase === 'work' ? 'Pomodoro' : 'Break'
  return s.mode === 'countdown' ? 'Countdown' : 'Stopwatch'
}
function statusLabel(s: FocusSession) {
  if (s.status === 'cancelled') return 'Cancelled'
  if (s.phase !== 'work') return 'Break'
  return 'Focus'
}
