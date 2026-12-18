/**
 * Sound and browser-notification helpers. Every call is guarded so the app
 * still works in browsers or contexts where these APIs are unavailable.
 */

let audioCtx: AudioContext | null = null

export function playChime(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    audioCtx ??= new Ctor()
    const ctx = audioCtx
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 1)
  } catch {
    // Audio blocked by autoplay policy: silently skip, the visual state still updates.
  }
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.Notification !== 'undefined' && window.Notification !== null
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return notificationsSupported() ? Notification.permission : 'unsupported'
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

export function notify(title: string, body: string, enabled: boolean): void {
  if (!enabled || !notificationsSupported() || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, icon: '/favicon.svg', tag: title })
  } catch {
    // Some mobile browsers only allow notifications via a service worker; fail quietly.
  }
}
