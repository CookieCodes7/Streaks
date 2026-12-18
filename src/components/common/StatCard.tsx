import type { ReactNode } from 'react'
import { Card } from './Card'
import { cn } from '@/lib/cn'

export type Tone = 'emerald' | 'violet' | 'cyan' | 'blue' | 'orange'

const TONE_TEXT: Record<Tone, string> = {
  emerald: 'text-[#52e6a3]',
  violet: 'text-[#a79cff]',
  cyan: 'text-[#43d9d0]',
  blue: 'text-[#56b9ff]',
  orange: 'text-[#ffb86b]',
}
const TONE_GLOW: Record<Tone, string> = {
  emerald: 'bg-[#52e6a3]/20',
  violet: 'bg-[#8b7cff]/20',
  cyan: 'bg-[#43d9d0]/20',
  blue: 'bg-[#56b9ff]/20',
  orange: 'bg-[#ffb86b]/20',
}

/** StatCard: a glass metric tile with an accent icon and a soft tone glow. */
export function StatCard({ icon, label, value, hint, tone = 'emerald', className }: {
  icon: ReactNode
  label: string
  value: string
  hint?: string
  tone?: Tone
  className?: string
}) {
  return (
    <Card variant="standard" interactive className={cn('relative overflow-hidden p-4 sm:p-5', className)}>
      <span aria-hidden className={cn('pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl', TONE_GLOW[tone])} />
      <div className={cn('relative flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em]', TONE_TEXT[tone])}>
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-white/[0.06]">{icon}</span>
        <span className="text-muted">{label}</span>
      </div>
      <p className="font-display relative mt-3 text-[26px] font-semibold leading-none tabular-nums sm:text-[30px]">{value}</p>
      {hint && <p className="relative mt-2 truncate text-xs text-muted">{hint}</p>}
    </Card>
  )
}
