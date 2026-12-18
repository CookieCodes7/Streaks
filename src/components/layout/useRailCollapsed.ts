import { useEffect, useState } from 'react'

const KEY = 'streak-rail-collapsed'

/** Collapsed state persisted per device. Kept out of the domain store: it is pure UI preference. */
export function useRailCollapsed() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    try { return window.localStorage.getItem(KEY) === '1' } catch { return false }
  })
  useEffect(() => {
    try { window.localStorage.setItem(KEY, collapsed ? '1' : '0') } catch { /* storage unavailable */ }
  }, [collapsed])
  return { collapsed, toggle: () => setCollapsed((c) => !c) }
}
