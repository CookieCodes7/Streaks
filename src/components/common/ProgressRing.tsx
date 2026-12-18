import { useEffect, useState } from 'react'

interface Props {
  percent: number
  size?: number
  stroke?: number
  label?: string
  /** Gradient stop pair for the arc. */
  from?: string
  to?: string
}

/** AnimatedRing: SVG progress with a gradient stroke, soft glow and eased transition. */
export function ProgressRing({ percent, size = 96, stroke = 8, label, from = '#43d9d0', to = '#52e6a3' }: Props) {
  const clamped = Math.max(0, Math.min(100, percent))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const id = `ring-${size}-${stroke}-${from.replace('#', '')}`

  // Start at 0 and animate to the target, so first paint sweeps in.
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(clamped))
    return () => cancelAnimationFrame(raf)
  }, [clamped])

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${clamped}% complete`} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
        <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        filter={clamped > 0 ? `url(#${id}-glow)` : undefined}
        className="transition-[stroke-dashoffset] duration-[900ms] ease-out motion-reduce:transition-none"
      />
    </svg>
  )
}
