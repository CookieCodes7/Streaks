import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type GlassVariant = 'standard' | 'crystal' | 'frost'

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant
  /** Lift and brighten on hover. Use for tappable or actionable cards. */
  interactive?: boolean
}

const VARIANT: Record<GlassVariant, string> = {
  standard: 'glass',
  crystal: 'glass-crystal',
  frost: 'glass-frost',
}

/** GlassCard: the single surface primitive. Every panel in the app is built from this. */
export function Card({ className, variant = 'standard', interactive = false, ...props }: Props) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] p-5 sm:p-6',
        VARIANT[variant],
        interactive && 'glass-interactive cursor-pointer',
        className,
      )}
      {...props}
    />
  )
}
