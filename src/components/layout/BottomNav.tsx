import { NavLink } from 'react-router-dom'
import { motion } from 'motion/react'
import { NAV_ITEMS } from '@/lib/nav'
import { cn } from '@/lib/cn'

/** Floating frosted pill with a sliding active indicator. Mobile only. */
export function BottomNav() {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-40 md:hidden"
    >
      <ul className="glass-frost mx-auto grid max-w-md grid-cols-6 rounded-[24px] p-1.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="relative">
            <NavLink
              to={to}
              aria-label={label}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center gap-1 rounded-[18px] py-2 text-[10px] font-medium transition-colors',
                  isActive ? 'text-text' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="bottomnav-active"
                      className="absolute inset-0 rounded-[18px] bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_0_20px_-6px_rgba(82,230,163,0.45)]"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    />
                  )}
                  <motion.span
                    className="relative"
                    animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  >
                    <Icon size={20} aria-hidden className={cn(isActive && 'text-[#52e6a3]')} />
                  </motion.span>
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
