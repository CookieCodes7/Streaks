import { useState } from 'react'
import { Pencil, Trophy, CalendarDays, Camera } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { GlowBadge } from '@/components/common/GlowBadge'
import { format } from 'date-fns'
import { useAppStore } from '@/store/useAppStore'
import { avatarGradient, initialsOf } from './avatar'
import { ProfileEditor } from './ProfileEditor'
import { useStampJoinDate } from './useProfileActions'

/** Large identity hero: avatar, name, tagline, join date and unlocked count. */
export function ProfileHero({ unlocked, total }: { unlocked: number; total: number }) {
  useStampJoinDate()
  const settings = useAppStore((s) => s.settings)
  const [editing, setEditing] = useState(false)
  const name = settings.displayName || 'Your profile'
  const joined = settings.createdAt ? format(new Date(settings.createdAt), 'MMMM yyyy') : null

  return (
    <>
      <Card variant="crystal" className="relative overflow-hidden p-6 sm:p-9">
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#8b7cff]/22 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#52e6a3]/14 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
            <div className="group relative shrink-0">
              <div
                className="grid h-24 w-24 place-items-center overflow-hidden rounded-[28px] font-display text-3xl font-semibold text-[#06080d] shadow-[0_0_40px_-8px_rgba(139,124,255,0.75),inset_0_1px_0_rgba(255,255,255,0.45)] sm:h-28 sm:w-28"
                style={settings.avatarImage ? undefined : { background: avatarGradient(settings.avatarColor) }}
              >
                {settings.avatarImage
                  ? <img src={settings.avatarImage} alt="" className="h-full w-full object-cover" />
                  : initialsOf(settings.displayName)}
              </div>
              <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-[#101218] ring-1 ring-inset ring-white/15 text-muted">
                <Camera size={14} aria-hidden />
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Personal profile</p>
              <h1 className="font-display mt-1.5 truncate text-[32px] font-semibold leading-tight tracking-[-0.03em] sm:text-[42px]">{name}</h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                {settings.tagline || 'Add a line that describes what you are building.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {joined && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1 text-xs text-muted ring-1 ring-inset ring-white/[0.08]">
                    <CalendarDays size={12} aria-hidden /> Member since {joined}
                  </span>
                )}
                <GlowBadge tone="orange"><Trophy size={11} aria-hidden />{unlocked} / {total} unlocked</GlowBadge>
              </div>
            </div>
          </div>
          <Button variant="primary" onClick={() => setEditing(true)} className="self-start sm:self-auto">
            <Pencil size={15} />Edit profile
          </Button>
        </div>
      </Card>
      <ProfileEditor open={editing} onClose={() => setEditing(false)} />
    </>
  )
}
