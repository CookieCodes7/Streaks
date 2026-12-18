import { create } from 'zustand'
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import { useEffect } from 'react'

type ToastKind = 'success' | 'error'
interface ToastItem { id: number; kind: ToastKind; message: string }

interface ToastState {
  items: ToastItem[]
  push: (kind: ToastKind, message: string) => void
  dismiss: (id: number) => void
}

let seq = 0
export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (kind, message) => set((s) => ({ items: [...s.items, { id: ++seq, kind, message }] })),
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}))

export const toast = {
  success: (m: string) => useToastStore.getState().push('success', m),
  error: (m: string) => useToastStore.getState().push('error', m),
}

function ToastRow({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss)
  useEffect(() => {
    const t = setTimeout(() => dismiss(item.id), 3200)
    return () => clearTimeout(t)
  }, [item.id, dismiss])
  const Icon = item.kind === 'success' ? CheckCircle2 : AlertTriangle
  return (
    <div role="status" className="glass-frost flex items-center gap-2.5 rounded-[16px] px-4 py-3 text-sm animate-rise">
      <Icon size={16} className={item.kind === 'success' ? 'text-[#52e6a3] drop-shadow-[0_0_6px_rgba(82,230,163,0.7)]' : 'text-[#f0616d]'} aria-hidden />
      <span>{item.message}</span>
    </div>
  )
}

export function Toaster() {
  const items = useToastStore((s) => s.items)
  return (
    <div aria-live="polite" className="fixed bottom-24 md:bottom-6 right-4 left-4 md:left-auto z-[60] flex flex-col gap-2 items-end pointer-events-none">
      {items.map((i) => (
        <div key={i.id} className="pointer-events-auto"><ToastRow item={i} /></div>
      ))}
    </div>
  )
}
