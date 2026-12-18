/** Avatar gradient palette. Keys are persisted; values are the visual treatment. */
export const AVATAR_COLOURS: Record<string, { from: string; to: string; label: string }> = {
  violet: { from: '#8b7cff', to: '#43d9d0', label: 'Violet' },
  emerald: { from: '#6ff0b6', to: '#3fc98a', label: 'Emerald' },
  amber: { from: '#ffd49a', to: '#ffb86b', label: 'Amber' },
  blue: { from: '#8ccfff', to: '#56b9ff', label: 'Blue' },
  rose: { from: '#ffb1b7', to: '#f0616d', label: 'Rose' },
}

export function avatarGradient(key: string): string {
  const c = AVATAR_COLOURS[key] ?? AVATAR_COLOURS.violet
  return `linear-gradient(135deg, ${c.from}, ${c.to})`
}

/** Up to two initials from a display name, falling back to a neutral mark. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '·'
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/**
 * Downscale an uploaded image to a small square data URL. Keeps localStorage
 * usage small (the store is capped around 5 MB). Rejects non-images.
 */
export async function fileToAvatarDataUrl(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file')
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image processing unavailable in this browser')
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.86)
}
