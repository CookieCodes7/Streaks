import type { Completion, CompletionSource, DateKey } from '@/types'
import { newId } from './ids'

export function makeCompletion(
  activityId: string,
  date: DateKey,
  opts: { value?: number; seconds?: number; source?: CompletionSource; id?: string; createdAt?: string } = {},
): Completion {
  const now = new Date().toISOString()
  return {
    id: opts.id ?? newId(),
    activityId,
    date,
    value: opts.value,
    seconds: opts.seconds,
    source: opts.source ?? 'manual',
    createdAt: opts.createdAt ?? now,
    updatedAt: now,
  }
}
