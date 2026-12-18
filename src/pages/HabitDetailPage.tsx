import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Archive, ArchiveRestore, Pencil, Trash2, Flame } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { EmptyState } from '@/components/common/EmptyState'
import { ActivityForm } from '@/features/habits/ActivityForm'
import { describeSchedule } from '@/features/habits/describeSchedule'
import { categoryTone, CATEGORY_TONE } from '@/features/habits/categoryTone'
import { useActivityActions } from '@/features/habits/useActivityActions'
import { useAppStore } from '@/store/useAppStore'
import { computeStreakStats } from '@/services/streaks'
import { streakFor } from '@/services/streakFor'
import { isDoneForActivity } from '@/services/analytics'
import { toast } from '@/components/common/Toast'
import type { ActivityFormValues } from '@/features/habits/activityForm.schema'

export default function HabitDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const activity = useAppStore((s) => s.activities.find((a) => a.id === id))
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const firstDay = useAppStore((s) => s.settings.firstDayOfWeek)
  const updateActivity = useAppStore((s) => s.updateActivity)
  const archiveActivity = useAppStore((s) => s.archiveActivity)
  const deleteActivity = useAppStore((s) => s.deleteActivity)
  const { update } = useActivityActions()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!activity) {
    return (
      <Card>
        <EmptyState
          icon={<ArrowLeft size={20} aria-hidden />}
          title="Habit not found"
          description="It may have been deleted."
          action={<Link to="/habits" className="text-sm font-medium text-[#52e6a3]">Back to habits</Link>}
        />
      </Card>
    )
  }

  const mine = completions.filter((c) => c.activityId === activity.id)
  const { current, longest } = streakFor(activity, mine, sessions, freezes, firstDay)
  const stats = computeStreakStats(activity, mine, sessions, freezes)
  const totalDone = mine.filter((c) => isDoneForActivity(activity, c, sessions, c.date)).length
  const recent = [...mine].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10)

  const handleEdit = (v: ActivityFormValues) => {
    update(activity, v)
    setEditing(false)
    toast.success('Habit updated')
  }

  const toggleArchive = () => {
    if (activity.archivedAt) {
      updateActivity(activity.id, { archivedAt: undefined })
      toast.success('Habit restored')
    } else {
      archiveActivity(activity.id, new Date().toISOString())
      toast.success('Habit archived')
    }
  }

  const handleDelete = () => {
    deleteActivity(activity.id)
    toast.success('Habit deleted')
    navigate('/habits', { replace: true })
  }

  const tone = categoryTone(activity.category)
  const style = CATEGORY_TONE[tone]

  return (
    <>
      <Link to="/habits" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted no-underline transition-colors hover:text-text">
        <ArrowLeft size={16} /> Habits
      </Link>

      {/* Identity */}
      <Card variant="crystal" className="relative mb-6 overflow-hidden p-6 sm:p-8">
        <span aria-hidden className={`pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl opacity-40 ${style.rule}`} />
        <div className="relative flex items-start gap-5">
          <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-[20px] text-3xl ring-1 ring-inset ${style.tile}`} aria-hidden>{activity.icon}</div>
          <div className="min-w-0 flex-1">
            <p className={`text-[11px] font-medium uppercase tracking-[0.16em] ${style.text}`}>{activity.category}{activity.archivedAt && ' · Archived'}</p>
            <h1 className="font-display mt-1 truncate text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">{activity.name}</h1>
            <p className="mt-1.5 text-sm text-muted">{describeSchedule(activity.schedule)}</p>
          </div>
        </div>
      </Card>

      {/* Metrics: streak is the hero */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card variant="crystal" className="col-span-2 p-5 lg:col-span-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Current streak</p>
          <p className="font-display mt-2 flex items-center gap-2 text-4xl font-semibold tabular-nums text-[#ffb86b]">
            <Flame size={26} className={current > 0 ? 'animate-flame' : ''} aria-hidden />{current}
          </p>
        </Card>
        <Card className="p-5"><p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Longest</p><p className="font-display mt-2 text-3xl font-semibold tabular-nums">{longest}</p></Card>
        <Card className="p-5"><p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Completions</p><p className="font-display mt-2 text-3xl font-semibold tabular-nums">{totalDone}</p></Card>
        <Card className="p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Completion rate</p>
          <p className="font-display mt-2 text-3xl font-semibold tabular-nums text-[#52e6a3]">{stats.completionRate}%</p>
          <p className="mt-1 text-[11px] tabular-nums text-muted">{stats.missedScheduled} missed · {stats.frozenDates.length} frozen</p>
        </Card>
      </div>

      {/* Timeline */}
      <Card className="mb-6 p-5 sm:p-6">
        <h2 className="font-display mb-4 text-base font-semibold tracking-tight">Recent activity</h2>
        {recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No completions yet. Mark it complete on the Today screen.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {recent.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                <span className="flex items-center gap-3">
                  <span className={`h-2 w-2 rounded-full ${style.rule}`} aria-hidden />
                  <span className="tabular-nums">{c.date}</span>
                </span>
                <span className="tabular-nums text-muted">
                  {activity.type === 'measurable' ? `${c.value ?? 0} / ${activity.targetValue} ${activity.targetUnit ?? ''}` : 'Done'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {activity.description && (
        <Card className="mb-6 p-5 sm:p-6">
          <h2 className="font-display mb-2 text-base font-semibold tracking-tight">Description</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{activity.description}</p>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => setEditing(true)}><Pencil size={16} />Edit</Button>
        <Button variant="secondary" onClick={toggleArchive}>
          {activity.archivedAt ? <><ArchiveRestore size={16} />Restore</> : <><Archive size={16} />Archive</>}
        </Button>
        <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />Delete</Button>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit habit">
        <ActivityForm initial={activity} onSubmit={handleEdit} onCancel={() => setEditing(false)} />
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete habit?">
        <p className="text-sm text-muted mb-5">
          This permanently removes <span className="text-text">{activity.name}</span> and all its completion history. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>Delete permanently</Button>
        </div>
      </Modal>
    </>
  )
}
