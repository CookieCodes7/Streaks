import { cn } from '@/lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-[16px] bg-white/[0.05] ring-1 ring-inset ring-white/[0.04]', className)} />
}
