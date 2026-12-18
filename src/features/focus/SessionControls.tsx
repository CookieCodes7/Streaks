import { Play, Pause, Square, X } from 'lucide-react'
import { Button } from '@/components/common/Button'

interface Props {
  status: 'idle' | 'running' | 'paused'
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onFinish: () => void
  onCancel: () => void
  disableStart?: boolean
  /** Use violet crystal controls while a focus session is live. */
  tone?: 'focus' | 'primary'
}

/** Timer controls: one dominant primary action, quiet secondary actions. */
export function SessionControls({ status, onStart, onPause, onResume, onFinish, onCancel, disableStart, tone = 'primary' }: Props) {
  const main = tone === 'focus' ? 'focus' : 'primary'
  if (status === 'idle') {
    return (
      <Button variant={main} size="lg" onClick={onStart} disabled={disableStart} className="min-w-44 h-14 text-base">
        <Play size={18} fill="currentColor" />Start
      </Button>
    )
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {status === 'running' ? (
        <Button variant={main} size="lg" onClick={onPause} className="min-w-36 h-14 text-base"><Pause size={18} fill="currentColor" />Pause</Button>
      ) : (
        <Button variant={main} size="lg" onClick={onResume} className="min-w-36 h-14 text-base"><Play size={18} fill="currentColor" />Resume</Button>
      )}
      <Button variant="secondary" size="lg" onClick={onFinish} className="h-14"><Square size={15} />Finish &amp; save</Button>
      <Button variant="ghost" size="lg" onClick={onCancel} aria-label="Cancel session" className="h-14"><X size={18} />Cancel</Button>
    </div>
  )
}
