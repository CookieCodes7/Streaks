import type { ReactNode } from 'react'

interface Props {
  fraction: number // 0..1
  size?: number
  /** 'focus' = violet/cyan palette while a session runs. 'idle' = quiet emerald. */
  tone?: 'focus' | 'idle' | 'break'
  children?: ReactNode
}

const PALETTE = {
  focus: { from: '#8b7cff', to: '#43d9d0', glow: 'rgba(139,124,255,0.45)' },
  idle: { from: '#43d9d0', to: '#52e6a3', glow: 'rgba(82,230,163,0.35)' },
  break: { from: '#ffb86b', to: '#ffd49a', glow: 'rgba(255,184,107,0.35)' },
}

/**
 * Multi-layer focus ring: a faint outer orbit, a soft glow track, and a gradient
 * arc with round caps. The arc eases with the timer; the outer orbit breathes slowly.
 */
export function FocusRing({ fraction, size = 260, tone = 'idle', children }: Props) {
  const stroke = 10
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const f = Math.max(0, Math.min(1, fraction))
  const p = PALETTE[tone]
  const id = `focus-grad-${tone}-${size}`
  const outerR = r + 16
  const outerC = 2 * Math.PI * outerR
  const tip = {
    x: size / 2 + r * Math.cos(2 * Math.PI * f - Math.PI / 2),
    y: size / 2 + r * Math.sin(2 * Math.PI * f - Math.PI / 2),
  }

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* ambient bloom behind the ring */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle, ${p.glow}, transparent 70%)` }}
      />
      <svg width={size} height={size} className="absolute inset-0 overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.from} />
            <stop offset="100%" stopColor={p.to} />
          </linearGradient>
          <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* outer orbit: hairline, slowly rotating dashes */}
        <circle
          cx={size / 2} cy={size / 2} r={outerR} fill="none"
          stroke="rgba(255,255,255,0.07)" strokeWidth={1}
          strokeDasharray="2 10"
          className="origin-center animate-[spin_60s_linear_infinite] motion-reduce:animate-none"
          style={{ transformOrigin: 'center' }}
        />
        <circle cx={size / 2} cy={size / 2} r={outerR} fill="none" stroke={`url(#${id})`} strokeOpacity="0.25" strokeWidth="1"
          strokeDasharray={`${outerC * f} ${outerC}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />

        {/* base track */}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />

        {/* progress arc */}
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - f)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          filter={f > 0 ? `url(#${id}-glow)` : undefined}
          className="transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none"
        />

        {/* leading luminous knob */}
        {f > 0.001 && f < 0.999 && (
          <circle cx={tip.x} cy={tip.y} r={stroke / 2 + 2} fill="#fff" opacity={0.9}
            style={{ filter: `drop-shadow(0 0 8px ${p.to})` }} />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}
