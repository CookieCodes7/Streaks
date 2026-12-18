import { useMemo, useState } from 'react'
import { Repeat, Plus, Search, Archive } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { SectionHeader } from '@/components/common/SectionHeader'
import { HabitCard } from '@/features/habits/HabitCard'
import { ActivityForm } from '@/features/habits/ActivityForm'
import { useActivityActions } from '@/features/habits/useActivityActions'
import { useAppStore } from '@/store/useAppStore'
import { toast } from '@/components/common/Toast'
import { cn } from '@/lib/cn'
import type { ActivityFormValues } from '@/features/habits/activityForm.schema'
import { CATEGORIES } from '@/features/habits/activityForm.schema'

/** Habits: a searchable, filterable library of activities with category colour. */
export default function HabitsPage() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('All')
  const { create } = useActivityActions()

  const active = activities.filter((a) => !a.archivedAt)
  const archived = activities.filter((a) => a.archivedAt)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return active.filter((a) =>
      (category === 'All' || a.category === category) &&
      (q === '' || a.name.toLowerCase().includes(q)),
    )
  }, [active, query, category])

  const handleCreate = (v: ActivityFormValues) => {
    create(v)
    setCreating(false)
    toast.success('Habit created')
  }

  const categories = ['All', ...CATEGORIES.filter((c) => active.some((a) => a.category === c))]

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{active.length} active</p>
          <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Habits</h1>
        </div>
        <Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} />New habit</Button>
      </header>

      {active.length === 0 ? (
        <Card variant="crystal">
          <EmptyState
            icon={<Repeat size={20} aria-hidden />}
            title="No habits yet"
            description="Habits are the things you want to do consistently. Each one builds its own streak."
            action={<Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} />Create a habit</Button>}
          />
        </Card>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search habits"
                aria-label="Search habits"
                className="field h-10 w-full pl-9 pr-3 text-sm outline-none"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label="Filter by category">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    'h-9 shrink-0 rounded-full px-3.5 text-xs font-medium transition-all',
                    category === c
                      ? 'bg-white/[0.12] text-text ring-1 ring-inset ring-white/25'
                      : 'bg-white/[0.03] text-muted ring-1 ring-inset ring-white/[0.06] hover:text-text',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">No habits match that search.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {filtered.map((a) => (
                <li key={a.id}><HabitCard activity={a} completions={completions} /></li>
              ))}
            </ul>
          )}
        </>
      )}

      {archived.length > 0 && (
        <section className="mt-12">
          <SectionHeader kicker="Stored away" title="Archived" action={<Archive size={16} className="text-muted" aria-hidden />} />
          <ul className="grid gap-3 md:grid-cols-2">
            {archived.map((a) => (
              <li key={a.id}><HabitCard activity={a} completions={completions} /></li>
            ))}
          </ul>
        </section>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="New habit">
        <ActivityForm onSubmit={handleCreate} onCancel={() => setCreating(false)} />
      </Modal>
    </>
  )
}
