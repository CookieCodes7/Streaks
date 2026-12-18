import { format, parseISO, addDays, startOfDay, isBefore, isAfter, differenceInCalendarDays } from 'date-fns'
import type { DateKey, Weekday } from '@/types'

/** Format a Date as a local YYYY-MM-DD key. Never uses toISOString (avoids UTC shifts). */
export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd')
}

export function fromDateKey(key: DateKey): Date {
  return startOfDay(parseISO(key))
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now)
}

export function shiftDay(key: DateKey, days: number): DateKey {
  return toDateKey(addDays(fromDateKey(key), days))
}

export function weekdayOf(key: DateKey): Weekday {
  return fromDateKey(key).getDay() as Weekday
}

export function isFutureDate(key: DateKey, now: Date = new Date()): boolean {
  return isAfter(fromDateKey(key), fromDateKey(todayKey(now)))
}

export function isBeforeDate(a: DateKey, b: DateKey): boolean {
  return isBefore(fromDateKey(a), fromDateKey(b))
}

export function isAfterDate(a: DateKey, b: DateKey): boolean {
  return isAfter(fromDateKey(a), fromDateKey(b))
}

export function daysBetween(from: DateKey, to: DateKey): number {
  return differenceInCalendarDays(fromDateKey(to), fromDateKey(from))
}

export function formatLongDate(key: DateKey): string {
  return format(fromDateKey(key), 'EEEE, d MMMM')
}
