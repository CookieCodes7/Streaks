import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useTicker } from '@/features/focus/useTicker'
import { useActiveSession } from '@/features/focus/useFocusSession'
import { useAutoSettle } from '@/features/focus/useAutoSettle'
import { MilestoneWatcher } from '@/features/today/MilestoneWatcher'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'

/**
 * App frame. Owns the ambient background, which shifts to the violet focus field
 * while a session runs, and mounts the cross-cutting watchers once.
 */
export function AppShell() {
  const active = useActiveSession()
  const now = useTicker(!!active, 1000)
  useAutoSettle(now)
  const location = useLocation()
  const reduce = useReducedMotion()

  return (
    <>
      <MilestoneWatcher />
      <div className="ambient" data-mode={active ? 'focus' : 'default'} aria-hidden />
      <div className="flex min-h-dvh">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-x-hidden pb-32 md:pb-0">
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 md:py-8 lg:px-10 xl:px-12">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
        <BottomNav />
      </div>
    </>
  )
}
