import type { ReactNode } from 'react'

/** Editorial section label: small uppercase kicker with an optional title and trailing action. */
export function SectionHeader({ kicker, title, action }: { kicker?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {kicker && <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{kicker}</p>}
        <h2 className="font-display text-xl font-semibold tracking-tight sm:text-[22px]">{title}</h2>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
