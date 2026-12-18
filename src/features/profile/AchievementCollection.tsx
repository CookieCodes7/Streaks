import { useMemo } from 'react'
import { Lock, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { format } from 'date-fns'
import { Card } from '@/components/common/Card'
import { GlowBadge } from '@/components/common/GlowBadge'
import { useAppStore } from '@/store/useAppStore'
import { evaluateAchievements, ACHIEVEMENTS } from '@/services/achievements'
import { cn } from '@/lib/cn'

/** Achievement category for grouping. Derived from each achievement's id. */
function categoryOf(id: string): 'Beginnings' | 'Consistency' | 'Volume' | 'Focus' | 'Mastery' {
  if (id === 'first-completion') return 'Beginnings'
  if (id.startsWith('streak-') || id === 'multi-habit') return 'Consistency'
  if (id === 'completions-100') return 'Volume'
  if (id.startsWith('focus-')) return 'Focus'
  return 'Mastery'
}
const CATEGORY_ORDER = ['Beginnings', 'Consistency', 'Volume', 'Focus', 'Mastery'] as const

/** Collectible achievements, grouped by category, each with a real unlock date when earned. */
export function AchievementCollection() {
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const achievements = useAppStore((s) => s.achievements)

  const statuses = useMemo(
    () => evaluateAchievements({ activities, completions, sessions, freezes }, new Set(achievements.map((a) => a.id))),
    [activities, completions, sessions, freezes, achievements],
  )
  const unlockedAt = (id: string) => achievements.find((a) => a.id === id)?.unlockedAt

  const groups = CATEGORY_ORDER.map((cat) => ({
    cat,
    items: statuses.filter((st) => categoryOf(st.def.id) === cat),
  })).filter((g) => g.items.length > 0)

  return (
    <div className="space-y-8">
      {groups.map(({ cat, items }) => (
        <section key={cat}>
          <div className="mb-3 flex items-center gap-3">
            <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-muted">{cat}</h3>
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" aria-hidden />
            <span className="text-xs tabular-nums text-muted">{items.filter((i) => i.unlocked).length}/{items.length}</span>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((st) => {
              const pct = st.target ? Math.min(100, Math.round((st.current / st.target) * 100)) : 0
              const date = unlockedAt(st.def.id)
              return (
                <motion.li
                  key={st.def.id}
                  whileHover={{ y: -3 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                  className="list-none"
                >
                  <Card
                    className={cn(
                      'group relative flex h-full gap-4 overflow-hidden p-5 transition-shadow duration-300',
                      st.unlocked
                        ? 'bg-[linear-gradient(135deg,rgba(255,184,107,0.10),transparent_60%)] ring-1 ring-inset ring-[#ffb86b]/28 hover:shadow-[0_18px_40px_-16px_rgba(255,184,107,0.5)]'
                        : 'opacity-80 hover:opacity-100',
                    )}
                  >
                    {st.unlocked && (
                      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#ffb86b]/20 blur-2xl" />
                    )}
                    <div
                      className={cn(
                        'relative grid h-12 w-12 shrink-0 place-items-center rounded-[16px] text-2xl ring-1 ring-inset',
                        st.unlocked
                          ? 'bg-gradient-to-br from-[#ffd49a]/35 to-[#ffb86b]/10 ring-[#ffb86b]/40 shadow-[0_0_28px_-6px_rgba(255,184,107,0.7)]'
                          : 'bg-white/[0.04] ring-white/[0.08] grayscale',
                      )}
                      aria-hidden
                    >
                      {st.unlocked ? st.def.icon : <Lock size={16} className="text-muted" />}
                    </div>
                    <div className="relative min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display truncate text-[15px] font-semibold">{st.def.name}</p>
                        {st.unlocked && <GlowBadge tone="orange"><Sparkles size={10} aria-hidden />Unlocked</GlowBadge>}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">{st.def.description}</p>
                      <div className="progress-track mt-3 h-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={st.target} aria-valuenow={Math.min(st.current, st.target)} aria-label={`${st.def.name} progress`}>
                        <div className="progress-fill" style={{ width: `${st.unlocked ? 100 : pct}%` }} />
                      </div>
                      <p className="mt-1.5 flex justify-between text-[11px] tabular-nums text-muted">
                        <span>{st.unlocked ? 'Complete' : `${Math.floor(st.current * 10) / 10} / ${st.target}`}</span>
                        {st.unlocked && date && <span>{format(new Date(date), 'd MMM yyyy')}</span>}
                      </p>
                    </div>
                  </Card>
                </motion.li>
              )
            })}
          </ul>
        </section>
      ))}
      <p className="sr-only">{ACHIEVEMENTS.length} achievements in total</p>
    </div>
  )
}
