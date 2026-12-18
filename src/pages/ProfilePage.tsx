import { useMemo } from 'react'
import { Star, BarChart3, Medal } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Card } from '@/components/common/Card'
import { SectionHeader } from '@/components/common/SectionHeader'
import { ProfileHero } from '@/features/profile/ProfileHero'
import { StatGrid, ProductivityOverview, RecordsPanel } from '@/features/profile/ProfileSections'
import { AchievementCollection } from '@/features/profile/AchievementCollection'
import { Heatmap } from '@/features/insights/Heatmap'
import { useAppStore } from '@/store/useAppStore'
import { evaluateAchievements } from '@/services/achievements'

/**
 * Profile: a composed personal page. Hero, statistics, productivity journey,
 * contribution history, records and the achievement collection. Every figure
 * comes from stored data; each section handles its own empty state.
 */
export default function ProfilePage() {
  const reduce = useReducedMotion()
  const activities = useAppStore((s) => s.activities)
  const completions = useAppStore((s) => s.completions)
  const sessions = useAppStore((s) => s.sessions)
  const freezes = useAppStore((s) => s.freezes)
  const achievements = useAppStore((s) => s.achievements)

  const statuses = useMemo(
    () => evaluateAchievements({ activities, completions, sessions, freezes }, new Set(achievements.map((a) => a.id))),
    [activities, completions, sessions, freezes, achievements],
  )
  const unlocked = statuses.filter((s) => s.unlocked).length

  const section = (i: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] as const } }

  return (
    <>
      <motion.div {...section(0)}>
        <ProfileHero unlocked={unlocked} total={statuses.length} />
      </motion.div>

      <motion.div {...section(1)} className="mt-10">
        <StatGrid />
      </motion.div>

      <motion.section {...section(2)} className="mt-12">
        <SectionHeader kicker="Journey" title="Productivity overview" />
        <ProductivityOverview />
      </motion.section>

      <motion.section {...section(3)} className="mt-12">
        <Card variant="standard" className="p-5 sm:p-6">
          <SectionHeader kicker="History" title="Contribution calendar" action={<BarChart3 size={16} className="text-muted" aria-hidden />} />
          <Heatmap />
        </Card>
      </motion.section>

      <motion.section {...section(4)} className="mt-12">
        <SectionHeader kicker="Hall of records" title="Personal records" action={<Star size={16} className="text-muted" aria-hidden />} />
        <RecordsPanel />
      </motion.section>

      <motion.section {...section(5)} className="mt-12 mb-8">
        <SectionHeader kicker="Collection" title="Achievements" action={<Medal size={16} className="text-muted" aria-hidden />} />
        <AchievementCollection />
      </motion.section>

      <span className="sr-only">{unlocked} achievements unlocked</span>
    </>
  )
}
