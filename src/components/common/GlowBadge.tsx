import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { Tone } from './StatCard'

const TONE: Record<Tone, string> = {
  emerald: 'bg-[#52e6a3]/12 text-[#7af0b8] ring-[#52e6a3]/25 shadow-[0_0_18px_-4px_rgba(82,230,163,0.5)]',
  violet: 'bg-[#8b7cff]/12 text-[#b6adff] ring-[#8b7cff]/25 shadow-[0_0_18px_-4px_rgba(139,124,255,0.5)]',
  cyan: 'bg-[#43d9d0]/12 text-[#7fe9e2] ring-[#43d9d0]/25 shadow-[0_0_18px_-4px_rgba(67,217,208,0.5)]',
  blue: 'bg-[#56b9ff]/12 text-[#8ccfff] ring-[#56b9ff]/25 shadow-[0_0_18px_-4px_rgba(86,185,255,0.5)]',
  orange: 'bg-[#ffb86b]/12 text-[#ffc98e] ring-[#ffb86b]/25 shadow-[0_0_18px_-4px_rgba(255,184,107,0.5)]',
}

/** GlowBadge: compact pill for streaks, counts and status. */
export function GlowBadge({ children, tone = 'emerald', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ring-1 ring-inset', TONE[tone], className)}>
      {children}
    </span>
  )
}
