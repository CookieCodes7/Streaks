import { useRef, useState } from 'react'
import { Download, Upload, Trash2, Bell, Moon, Timer, UserRound, Database } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useAppStore } from '@/store/useAppStore'
import { buildBackup, parseBackup, activityHistoryCsv, downloadText, BackupError } from '@/services/dataPorter'
import { requestNotificationPermission, notificationPermission } from '@/services/alerts'
import { toast } from '@/components/common/Toast'
import type { Settings } from '@/types'
import { cn } from '@/lib/cn'

const ACCENTS = ['#46c987', '#4aa3ff', '#f2b84b', '#f0616d', '#b78bff']
const fieldClass = 'field h-10 w-full px-3.5 text-sm outline-none'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2.5 border-b border-white/[0.06] py-4 last:border-0 sm:grid-cols-[190px_1fr] sm:items-center">
      <span className="text-sm font-medium">{label}</span>
      <div>{children}</div>
    </div>
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full transition-all duration-300',
        checked
          ? 'bg-gradient-to-r from-[#43d9d0] to-[#52e6a3] shadow-[0_0_18px_-4px_rgba(82,230,163,0.7)]'
          : 'bg-white/[0.08] ring-1 ring-inset ring-white/[0.1]',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] transition-transform duration-300',
          checked ? 'translate-x-5' : 'translate-x-0.5',
        )}
        style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.4, 0.64, 1)' }}
      />
    </button>
  )
}

export default function SettingsPage() {
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const replaceAll = useAppStore((s) => s.replaceAll)
  const resetAll = useAppStore((s) => s.resetAll)
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseBackup> | null>(null)
  const [perm, setPerm] = useState(notificationPermission())

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => updateSettings({ [k]: v } as Partial<Settings>)
  const setPomo = (patch: Partial<Settings['pomodoro']>) => updateSettings({ pomodoro: { ...settings.pomodoro, ...patch } })

  const exportJson = () => {
    const st = useAppStore.getState()
    downloadText(`streak-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(buildBackup(st), null, 2), 'application/json')
    toast.success('Backup downloaded')
  }
  const exportCsv = () => {
    const st = useAppStore.getState()
    downloadText(`streak-history-${new Date().toISOString().slice(0, 10)}.csv`, activityHistoryCsv(st.activities, st.completions, st.sessions), 'text/csv')
    toast.success('History exported')
  }

  const onFile = async (file: File) => {
    try {
      const parsed = parseBackup(await file.text())
      setPendingImport(parsed)
    } catch (e) {
      toast.error(e instanceof BackupError ? e.message : 'Could not read that file')
    }
  }

  const confirmImport = () => {
    if (!pendingImport) return
    replaceAll(pendingImport)
    setPendingImport(null)
    toast.success('Backup restored')
  }

  const enableNotifications = async () => {
    const result = await requestNotificationPermission()
    setPerm(notificationPermission())
    if (result === 'granted') {
      set('notificationsEnabled', true)
      toast.success('Notifications enabled')
    } else if (result === 'unsupported') {
      toast.error('This browser does not support notifications')
    } else {
      toast.error('Permission was not granted')
    }
  }

  const reset = () => {
    resetAll()
    setConfirmReset(false)
    toast.success('All data was reset')
  }

  return (
    <>
      <header className="mb-8">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Preferences</p>
        <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">Settings</h1>
        <p className="mt-2 text-sm text-muted">Saved automatically on this device.</p>
      </header>

      <div className="space-y-5">
        <Card>
          <h2 className="font-display mb-2 flex items-center gap-2 text-base font-semibold tracking-tight"><UserRound size={16} aria-hidden />General</h2>
          <Row label="Display name">
            <input className={fieldClass} value={settings.displayName} placeholder="Your name" maxLength={40}
              onChange={(e) => set('displayName', e.target.value)} aria-label="Display name" />
          </Row>
          <Row label="Timezone">
            <input className={fieldClass} value={settings.timezone} onChange={(e) => set('timezone', e.target.value)} aria-label="Timezone" />
            <p className="mt-1 text-xs text-muted">Dates are stored as calendar days in this timezone.</p>
          </Row>
          <Row label="Date format">
            <select className={fieldClass} value={settings.dateFormat} onChange={(e) => set('dateFormat', e.target.value as Settings['dateFormat'])} aria-label="Date format">
              <option value="dd/MM/yyyy">DD/MM/YYYY</option>
              <option value="MM/dd/yyyy">MM/DD/YYYY</option>
              <option value="yyyy-MM-dd">YYYY-MM-DD</option>
            </select>
          </Row>
          <Row label="First day of week">
            <select className={fieldClass} value={settings.firstDayOfWeek} onChange={(e) => set('firstDayOfWeek', Number(e.target.value) as 0 | 1)} aria-label="First day of week">
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </Row>
        </Card>

        <Card>
          <h2 className="font-display mb-2 flex items-center gap-2 text-base font-semibold tracking-tight"><Moon size={16} aria-hidden />Appearance</h2>
          <Row label="Theme">
            <div className="grid grid-cols-3 gap-2">
              {(['dark', 'light', 'system'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={settings.theme === t} onClick={() => set('theme', t)}
                  className={cn('h-9 rounded-[12px] text-sm capitalize transition-all', settings.theme === t ? 'btn-crystal btn-primary' : 'bg-white/[0.04] text-muted ring-1 ring-inset ring-white/[0.08] hover:text-text')}>{t}</button>
              ))}
            </div>
            {settings.theme === 'light' && (
              <p className="mt-2 text-xs text-muted">Light theme is saved. The interface is currently designed for dark mode, so colours will stay dark until a light palette ships.</p>
            )}
          </Row>
          <Row label="Accent colour">
            <div className="flex gap-2">
              {ACCENTS.map((c) => (
                <button key={c} type="button" aria-label={`Accent ${c}`} aria-pressed={settings.accent === c} onClick={() => set('accent', c)}
                  className={cn('h-7 w-7 rounded-full', settings.accent === c && 'ring-2 ring-offset-2 ring-offset-card ring-text')} style={{ background: c }} />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Saved as your preference. The app accent is fixed to green in this build.</p>
          </Row>
        </Card>

        <Card>
          <h2 className="font-display mb-2 flex items-center gap-2 text-base font-semibold tracking-tight"><Timer size={16} aria-hidden />Focus timer</h2>
          <Row label="Default focus duration">
            <div className="flex items-center gap-2">
              <input type="number" min={1} max={600} className={cn(fieldClass, 'w-28')} value={settings.defaultFocusMinutes}
                onChange={(e) => set('defaultFocusMinutes', Math.max(1, Math.min(600, Number(e.target.value) || 1)))} aria-label="Default focus minutes" />
              <span className="text-sm text-muted">minutes</span>
            </div>
          </Row>
          <Row label="Pomodoro work / short break">
            <div className="flex items-center gap-2">
              <input type="number" min={1} className={cn(fieldClass, 'w-20')} value={settings.pomodoro.workMinutes} onChange={(e) => setPomo({ workMinutes: Math.max(1, Number(e.target.value) || 1) })} aria-label="Work minutes" />
              <span className="text-muted">/</span>
              <input type="number" min={1} className={cn(fieldClass, 'w-20')} value={settings.pomodoro.shortBreakMinutes} onChange={(e) => setPomo({ shortBreakMinutes: Math.max(1, Number(e.target.value) || 1) })} aria-label="Short break minutes" />
            </div>
          </Row>
          <Row label="Long break">
            <div className="flex items-center gap-2">
              <input type="number" min={1} className={cn(fieldClass, 'w-20')} value={settings.pomodoro.longBreakMinutes} onChange={(e) => setPomo({ longBreakMinutes: Math.max(1, Number(e.target.value) || 1) })} aria-label="Long break minutes" />
              <span className="text-sm text-muted whitespace-nowrap">after every</span>
              <input type="number" min={1} className={cn(fieldClass, 'w-20')} value={settings.pomodoro.longBreakEvery} onChange={(e) => setPomo({ longBreakEvery: Math.max(1, Number(e.target.value) || 1) })} aria-label="Long break interval" />
              <span className="text-sm text-muted">blocks</span>
            </div>
          </Row>
          <Row label="Auto-start next phase"><Toggle label="Auto-start next phase" checked={settings.pomodoro.autoTransition} onChange={(v) => setPomo({ autoTransition: v })} /></Row>
          <Row label="Sound on completion"><Toggle label="Sound on completion" checked={settings.soundEnabled} onChange={(v) => set('soundEnabled', v)} /></Row>
        </Card>

        <Card>
          <h2 className="font-display mb-2 flex items-center gap-2 text-base font-semibold tracking-tight"><Bell size={16} aria-hidden />Notifications</h2>
          <Row label="Browser notifications">
            <div className="flex flex-wrap items-center gap-3">
              {perm === 'granted' ? (
                <Toggle label="Browser notifications" checked={settings.notificationsEnabled} onChange={(v) => set('notificationsEnabled', v)} />
              ) : perm === 'unsupported' ? (
                <span className="text-sm text-muted">Not supported in this browser.</span>
              ) : (
                <Button variant="secondary" size="sm" onClick={enableNotifications} disabled={perm === 'denied'}>
                  {perm === 'denied' ? 'Blocked in browser settings' : 'Allow notifications'}
                </Button>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">Notifications appear only while STREAK is open in a browser tab. Background delivery needs a service worker and push server, which this build does not include.</p>
          </Row>
          <Row label="Focus completion alerts"><Toggle label="Focus completion alerts" checked={settings.focusCompleteAlerts} onChange={(v) => set('focusCompleteAlerts', v)} /></Row>
          <Row label="Streak milestone alerts"><Toggle label="Streak milestone alerts" checked={settings.milestoneAlerts} onChange={(v) => set('milestoneAlerts', v)} /></Row>
        </Card>

        <Card>
          <h2 className="font-display mb-2 flex items-center gap-2 text-base font-semibold tracking-tight"><Database size={16} aria-hidden />Data</h2>
          <Row label="Backup">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={exportJson}><Download size={14} />Export JSON</Button>
              <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} />Export history CSV</Button>
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}><Upload size={14} />Import backup</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose backup file"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
            </div>
            <p className="mt-2 text-xs text-muted">Importing replaces all current data. Export first if you want to keep it.</p>
          </Row>
          <Row label="Reset">
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}><Trash2 size={14} />Reset all data</Button>
          </Row>
        </Card>
      </div>

      <Modal open={!!pendingImport} onClose={() => setPendingImport(null)} title="Replace all data?">
        <p className="text-sm text-muted mb-4">
          This backup contains {pendingImport?.activities.length ?? 0} activities, {pendingImport?.completions.length ?? 0} completions and {pendingImport?.sessions.length ?? 0} focus sessions. Your current data will be replaced.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPendingImport(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmImport}>Replace data</Button>
        </div>
      </Modal>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all data?">
        <p className="text-sm text-muted mb-4">This permanently deletes every habit, completion, focus session and achievement on this device. Export a backup first if you might need it.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="danger" onClick={reset}>Delete everything</Button>
        </div>
      </Modal>

    </>
  )
}
