import { NavLink } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Flame, Settings, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NAV_ITEMS } from '@/lib/nav'
import { cn } from '@/lib/cn'
import { useBestStreak } from '@/features/today/useBestStreak'
import { useRailCollapsed } from './useRailCollapsed'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Floating glass navigation rail. Expanded shows labels; collapsed shows icons
 * with tooltips. The active item carries a sliding emerald-tinted pill, a thin
 * luminous rule and a small spring scale on its icon.
 */
export function Sidebar() {
  const { best } = useBestStreak()
  const { collapsed, toggle } = useRailCollapsed()
  const reduce = useReducedMotion()
  const width = collapsed ? 84 : 248

  return (
    <motion.aside
      aria-label="Primary navigation"
      className="sticky top-4 hidden h-[calc(100dvh-2rem)] shrink-0 self-start md:flex"
      animate={{ width }}
      initial={false}
      transition={reduce ? { duration: 0 } : { duration: 0.42, ease: EASE }}
      style={{ marginLeft: 16 }}
    >
      <div className="glass-frost relative flex h-full w-full flex-col overflow-hidden rounded-[28px] border-white/[0.1] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)]">
        {/* Logo + collapse control */}
        <div className={cn('flex h-[72px] items-center gap-3 px-4', collapsed && 'justify-center px-0')}>
          <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-[#6ff0b6] to-[#3fc98a] text-[#06120c] shadow-[0_0_26px_-4px_rgba(82,230,163,0.75),inset_0_1px_0_rgba(255,255,255,0.6)]">
            <Flame size={19} strokeWidth={2.4} />
          </div>
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                key="wordmark"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="font-display text-[15px] font-semibold tracking-[0.24em]"
              >
                STREAK
              </motion.span>
            )}
          </AnimatePresence>
          {!collapsed && (
            <button
              type="button"
              onClick={toggle}
              aria-label="Collapse navigation"
              className="ml-auto grid h-8 w-8 place-items-center rounded-[10px] text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Expand navigation"
            className="mx-auto -mt-1 mb-1 grid h-8 w-8 place-items-center rounded-[10px] text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
          >
            <PanelLeftOpen size={16} />
          </button>
        )}

        {/* Primary links */}
        <nav className={cn('mt-2 flex flex-1 flex-col gap-1.5', collapsed ? 'items-center px-3' : 'px-3')}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <div key={to} className="group relative w-full">
              <NavLink
                to={to}
                aria-label={label}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-11 w-full items-center rounded-[16px] text-sm font-medium transition-colors duration-200',
                    collapsed ? 'justify-center' : 'gap-3 px-3.5',
                    isActive ? 'text-text' : 'text-muted hover:text-text',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="rail-active"
                        aria-hidden
                        className="absolute inset-0 rounded-[16px] bg-gradient-to-r from-[#52e6a3]/18 via-[#52e6a3]/8 to-transparent ring-1 ring-inset ring-[#52e6a3]/25 shadow-[0_0_22px_-8px_rgba(82,230,163,0.7),inset_0_1px_0_rgba(255,255,255,0.08)]"
                        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }}
                      />
                    )}
                    {isActive && (
                      <motion.span
                        layoutId="rail-rule"
                        aria-hidden
                        className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#52e6a3] shadow-[0_0_12px_rgba(82,230,163,0.9)]"
                        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }}
                      />
                    )}
                    <motion.span
                      className="relative grid shrink-0 place-items-center"
                      animate={{ scale: isActive ? 1.08 : 1 }}
                      whileHover={reduce ? undefined : { scale: 1.12 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                    >
                      <Icon size={19} aria-hidden className={cn('transition-colors', isActive && 'text-[#52e6a3]')} />
                    </motion.span>
                    {!collapsed && <span className="relative truncate">{label}</span>}
                  </>
                )}
              </NavLink>
              {/* Tooltip, only when collapsed */}
              {collapsed && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[10px] glass-frost px-2.5 py-1.5 text-xs font-medium opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:opacity-100 -translate-x-1"
                >
                  {label}
                </span>
              )}
            </div>
          ))}
        </nav>

        {/* Footer: compact streak, then settings */}
        <div className={cn('flex flex-col gap-2 p-3', collapsed && 'items-center')}>
          <div className="group relative w-full">
            <div
              className={cn(
                'flex items-center rounded-[16px] bg-gradient-to-r from-[#ffb86b]/14 to-transparent ring-1 ring-inset ring-[#ffb86b]/20',
                collapsed ? 'h-11 w-11 justify-center' : 'h-12 gap-3 px-3.5',
              )}
              aria-label={`Best current streak: ${best} ${best === 1 ? 'day' : 'days'}`}
            >
              <Flame size={16} className={cn('shrink-0 text-[#ffb86b]', best > 0 && 'animate-flame')} aria-hidden />
              {!collapsed && (
                <p className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="font-display text-base font-semibold text-text">{best}</span>
                  <span className="text-xs text-muted">{best === 1 ? 'day streak' : 'day streak'}</span>
                </p>
              )}
            </div>
            {collapsed && (
              <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[10px] glass-frost px-2.5 py-1.5 text-xs font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {best} {best === 1 ? 'day' : 'days'} best streak
              </span>
            )}
          </div>

          <div className="group relative w-full">
            <NavLink
              to="/settings"
              aria-label="Settings"
              className={({ isActive }) =>
                cn(
                  'flex h-10 w-full items-center rounded-[14px] text-sm transition-colors',
                  collapsed ? 'justify-center' : 'gap-3 px-3.5',
                  isActive ? 'bg-white/[0.08] text-text' : 'text-muted hover:bg-white/[0.05] hover:text-text',
                )
              }
            >
              <Settings size={18} aria-hidden className="shrink-0" />
              {!collapsed && 'Settings'}
            </NavLink>
            {collapsed && (
              <span role="tooltip" className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[10px] glass-frost px-2.5 py-1.5 text-xs font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                Settings
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.aside>
  )
}
