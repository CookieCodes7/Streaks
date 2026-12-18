import { useState } from 'react'
import { ListChecks, Plus, Flame, Clock, Snowflake, Settings as SettingsIcon, UserRound, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { StatCard } from '@/components/common/StatCard'
import { SectionHeader } from '@/components/common/SectionHeader'
import { DateStrip } from '@/features/today/DateStrip'
import { WeekSnapshot } from '@/features/today/WeekSnapshot'
import { HabitConsistency } from '@/features/today/HabitConsistency'
import { RecentSessions } from '@/features/today/RecentSessions'
import { ActivityRow } from '@/features/today/ActivityRow'
import { TimedActivityRow } from '@/features/today/TimedActivityRow'
import { useDaySummary } from '@/features/today/useToday'
import { useBestStreak } from '@/features/today/useBestStreak'
import { ActivityForm } from '@/features/habits/ActivityForm'
import { useActivityActions } from '@/features/habits/useActivityActions'
import { useAppStore } from '@/store/useAppStore'
import { focusSecondsOf } from '@/services/timer'
import { formatClock } from '@/features/focus/FocusRing'
import { spendFreeze } from '@/services/freezeActions'
import { classifyDay } from '@/services/dayStatus'
import { todayKey, isFutureDate } from '@/utils/dates'
import { toast } from '@/components/common/Toast'
import type { DateKey } from '@/types'
import type { ActivityFormValues } from '@/features/habits/activityForm.schema'

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } }
const rise = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
}

function greeting(d = new Date()) {
  const h = d.getHours()
  return h < 5 ? 'Late session' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function TodayPage() {
  const [date, setDate] = useState<DateKey>(todayKey())
  const [creating, setCreating] = useState(false)
  const summary = useDaySummary(date)
  const { create } = useActivityActions()
  const { activeStreaks } = useBestStreak()

  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const freezeAvailable = useAppStore((s) => s.freezeAvailable)
  const displayName = useAppStore((s) => s.settings.displayName)

  const focusToday = focusSecondsOf(sessions.filter((s) => s.date === date))
  const dayState = classifyDay(date, activities, completions, sessions, freezes)
  const canFreeze = !isFutureDate(date) && dayState.state === 'missed'
  const isToday = date === todayKey()

  const handleCreate = (v: ActivityFormValues) => {
    create(v)
    setCreating(false)
    toast.success('Created')
  }

  const freezeMissed = () => {
    for (const item of summary.items) {
      if (item.done) continue
      if (!spendFreeze(item.activity.id, date)) break
    }
  }

  const headline = isToday ? `${greeting()}${displayName ? `, ${displayName}` : ''}` : 'Day review'

  return (
    <>
      {/* Command header: compact, aligned, actions on the right */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
            {new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(date + 'T12:00:00'))}
          </p>
          <h1 className="font-display mt-1 text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]">{headline}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/profile" aria-label="Profile" className="glass grid h-10 w-10 place-items-center rounded-[14px] text-muted transition-colors hover:text-text md:hidden"><UserRound size={18} /></Link>
          <Link to="/settings" aria-label="Settings" className="glass grid h-10 w-10 place-items-center rounded-[14px] text-muted transition-colors hover:text-text md:hidden"><SettingsIcon size={18} /></Link>
          <Button variant="primary" onClick={() => setCreating(true)} className="h-10 px-4"><Plus size={16} />New</Button>
        </div>
      </header>

      <div className="mb-6 max-w-2xl"><DateStrip date={date} onChange={setDate} /></div>

      {/* Bento: daily progress leads, metrics and widgets compose around it */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="mb-10 grid auto-rows-min gap-4 md:grid-cols-6 xl:grid-cols-12">
        <motion.div variants={rise} className="md:col-span-4 xl:col-span-6"><Card variant="crystal" className="relative h-full overflow-hidden p-6 sm:p-7">
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#52e6a3]/12 blur-3xl" />
          <div className="relative flex items-center gap-6">
            <div className="relative shrink-0">
              <ProgressRing percent={summary.percent} size={128} stroke={10} />
              <div className="absolute inset-0 grid place-items-center">
                <p className="font-display text-[30px] font-semibold leading-none tabular-nums">{summary.percent}<span className="text-lg text-muted">%</span></p>
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Daily progress</p>
              <p className="font-display mt-1.5 text-2xl font-semibold tracking-tight">
                {summary.completed} <span className="text-muted">of {summary.total}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {summary.total === 0
                  ? 'Nothing scheduled for this day.'
                  : summary.remaining === 0 ? 'Everything done. Beautifully consistent.' : `${summary.remaining} remaining`}
              </p>
              {canFreeze && (
                <button
                  type="button"
                  onClick={freezeMissed}
                  disabled={freezeAvailable <= 0}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sky-400/10 px-3 py-1.5 text-xs font-medium text-sky-200 ring-1 ring-inset ring-sky-300/20 transition hover:bg-sky-400/15 disabled:opacity-40"
                >
                  <Snowflake size={13} aria-hidden />
                  {freezeAvailable > 0 ? `Use a streak freeze (${freezeAvailable} left)` : 'No streak freezes left'}
                </button>
              )}
            </div>
          </div>
        </Card></motion.div>

        <motion.div variants={rise} className="md:col-span-2 xl:col-span-2"><StatCard className="h-full" tone="cyan" icon={<Clock size={13} aria-hidden />} label="Focus" value={formatClock(focusToday)} hint={isToday ? 'Today' : 'That day'} /></motion.div>
        <motion.div variants={rise} className="md:col-span-2 xl:col-span-2"><StatCard className="h-full" tone="orange" icon={<Flame size={13} aria-hidden />} label="Streaks" value={String(activeStreaks)} hint="Active right now" /></motion.div>
        <motion.div variants={rise} className="md:col-span-3 xl:col-span-3"><WeekSnapshot selected={date} /></motion.div>
        <motion.div variants={rise} className="md:col-span-3 xl:col-span-3"><HabitConsistency /></motion.div>
        <motion.div variants={rise} className="md:col-span-6 xl:col-span-6"><RecentSessions date={date} /></motion.div>
      </motion.div>

      {/* Activity list */}
      <SectionHeader kicker={isToday ? 'Today' : 'Selected day'} title="Activities" />
      {summary.total > 0 ? (
        <motion.ul layout className="grid gap-3 md:grid-cols-2 xl:gap-4">
          {summary.items.map((item) =>
            item.activity.type === 'timed' ? (
              <TimedActivityRow key={item.activity.id} item={item} date={date} />
            ) : (
              <ActivityRow key={item.activity.id} item={item} date={date} />
            ),
          )}
        </motion.ul>
      ) : (
        <Card variant="crystal">
          <EmptyState
            icon={<ListChecks size={20} aria-hidden />}
            title="No activities scheduled"
            description="Create a habit or a timed task. Streaks and focus time build from your first completion."
            action={<Button variant="primary" onClick={() => setCreating(true)}><Sparkles size={15} />Create your first activity</Button>}
          />
        </Card>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New activity">
        <ActivityForm onSubmit={handleCreate} onCancel={() => setCreating(false)} />
      </Modal>
    </>
  )
}
