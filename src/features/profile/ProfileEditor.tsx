import { useEffect, useRef, useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { Input, Textarea, FieldLabel } from '@/components/common/Field'
import { useAppStore } from '@/store/useAppStore'
import { AVATAR_COLOURS, avatarGradient, initialsOf, fileToAvatarDataUrl } from './avatar'
import { useProfileEditor } from './useProfileActions'
import { cn } from '@/lib/cn'

/** Edit display name, tagline, avatar colour and optional uploaded picture. */
export function ProfileEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useAppStore((s) => s.settings)
  const { save } = useProfileEditor()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(settings.displayName)
  const [tagline, setTagline] = useState(settings.tagline)
  const [colour, setColour] = useState(settings.avatarColor)
  const [image, setImage] = useState<string | null | undefined>(settings.avatarImage)
  const [error, setError] = useState<string | null>(null)

  // Reset the draft from the stored profile each time the dialog opens.
  useEffect(() => {
    if (!open) return
    setName(settings.displayName)
    setTagline(settings.tagline)
    setColour(settings.avatarColor)
    setImage(settings.avatarImage)
    setError(null)
  }, [open, settings.displayName, settings.tagline, settings.avatarColor, settings.avatarImage])

  const onFile = async (file: File) => {
    try {
      setImage(await fileToAvatarDataUrl(file))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that image')
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length > 40) return setError('Name must be 40 characters or fewer')
    save({ displayName: name, tagline, avatarColor: colour, avatarImage: image ?? null })
    onClose()
  }

  const preview = name.trim() || 'Your profile'

  return (
    <Modal open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={submit} noValidate className="space-y-6">
        {/* Live preview */}
        <div className="flex items-center gap-4 rounded-[20px] bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.06]">
          <div
            className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[20px] font-display text-xl font-semibold text-[#06080d] shadow-[0_0_24px_-6px_rgba(139,124,255,0.7)]"
            style={image ? undefined : { background: avatarGradient(colour) }}
          >
            {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : initialsOf(name)}
          </div>
          <div className="min-w-0">
            <p className="font-display truncate text-base font-semibold">{preview}</p>
            <p className="truncate text-xs text-muted">{tagline || 'Your tagline appears here'}</p>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="profile-name">Display name</FieldLabel>
          <Input id="profile-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="How should STREAK address you?" />
        </div>

        <div>
          <FieldLabel htmlFor="profile-tagline">Tagline</FieldLabel>
          <Textarea id="profile-tagline" rows={2} maxLength={80} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. Building a calmer, sharper routine" />
          <p className="mt-1 text-right text-[11px] tabular-nums text-muted">{tagline.length}/80</p>
        </div>

        <div>
          <FieldLabel>Avatar colour</FieldLabel>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Avatar colour">
            {Object.entries(AVATAR_COLOURS).map(([key, c]) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={colour === key}
                aria-label={c.label}
                onClick={() => { setColour(key); setImage(null) }}
                className={cn(
                  'h-10 w-10 rounded-full transition-all duration-200 hover:scale-110',
                  colour === key && !image ? 'ring-2 ring-offset-2 ring-offset-[#101218] ring-white scale-110' : 'ring-1 ring-inset ring-white/15',
                )}
                style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Upload profile picture"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }}
          />
          <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>Upload picture</Button>
          {image && <Button type="button" variant="ghost" size="sm" onClick={() => setImage(null)}>Remove picture</Button>}
        </div>

        {error && <p role="alert" className="text-xs text-[#ffb1b7]">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save profile</Button>
        </div>
      </form>
    </Modal>
  )
}

