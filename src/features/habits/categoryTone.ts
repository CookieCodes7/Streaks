import type { Tone } from '@/components/common/StatCard'

/** Fixed category → accent mapping so a category reads the same colour everywhere. */
const MAP: Record<string, Tone> = {
  Health: 'emerald',
  Fitness: 'orange',
  Learning: 'blue',
  Productivity: 'cyan',
  Personal: 'violet',
  Lifestyle: 'emerald',
  Other: 'blue',
}

export function categoryTone(category: string): Tone {
  return MAP[category] ?? 'blue'
}

/** Tailwind class bundles per tone for the category rule, icon tile and label. */
export const CATEGORY_TONE: Record<Tone, { rule: string; tile: string; text: string }> = {
  emerald: { rule: 'bg-[#52e6a3] shadow-[0_0_10px_rgba(82,230,163,0.7)]', tile: 'bg-[#52e6a3]/10 ring-[#52e6a3]/25', text: 'text-[#7af0b8]' },
  violet: { rule: 'bg-[#8b7cff] shadow-[0_0_10px_rgba(139,124,255,0.7)]', tile: 'bg-[#8b7cff]/10 ring-[#8b7cff]/25', text: 'text-[#b6adff]' },
  cyan: { rule: 'bg-[#43d9d0] shadow-[0_0_10px_rgba(67,217,208,0.7)]', tile: 'bg-[#43d9d0]/10 ring-[#43d9d0]/25', text: 'text-[#7fe9e2]' },
  blue: { rule: 'bg-[#56b9ff] shadow-[0_0_10px_rgba(86,185,255,0.7)]', tile: 'bg-[#56b9ff]/10 ring-[#56b9ff]/25', text: 'text-[#8ccfff]' },
  orange: { rule: 'bg-[#ffb86b] shadow-[0_0_10px_rgba(255,184,107,0.7)]', tile: 'bg-[#ffb86b]/10 ring-[#ffb86b]/25', text: 'text-[#ffc98e]' },
}
