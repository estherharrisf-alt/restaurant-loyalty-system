// Pure date maths for the demo clock. Every function takes `now` explicitly.
// Monrovia runs on UTC all year, so the restaurant's calendar is the UTC calendar.

export const MINUTE_MS = 60_000
export const DAY_MS = 86_400_000
export const RESTAURANT_TIME_ZONE = 'Africa/Monrovia'

export function demoNow(realNow: Date, offsetMinutes: number): Date {
  return new Date(realNow.getTime() + offsetMinutes * MINUTE_MS)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS)
}

/**
 * When an offer issued at `issuedAt` stops working: the end of its last calendar day.
 * "Valid 14 days" from Dec 21 means usable until the end of Jan 4.
 */
export function offerExpiry(issuedAt: Date, validityDays: number): Date {
  const last = addDays(issuedAt, validityDays)
  return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate() + 1) - 1)
}

/** Calendar days left until the expiry day; 0 on the last day and once expired. */
export function daysLeft(expiresAt: Date, now: Date): number {
  if (expiresAt.getTime() <= now.getTime()) return 0
  return Math.max(0, calendarDaysBetween(now, expiresAt))
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime()
}

/** Calendar days between two instants (UTC calendar), e.g. join day = day 0. */
export function calendarDaysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())
  const b = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate())
  return Math.round((b - a) / DAY_MS)
}

/**
 * When the birthday text goes out: 10:00 on the 1st of the birthday month.
 * If the guest joins during their birthday month, it goes out the next day.
 */
export function birthdayTextDue(joinedAt: Date, birthdayMonth: number): Date {
  const month = joinedAt.getUTCMonth() + 1
  if (month === birthdayMonth) return addDays(joinedAt, 1)
  const year = birthdayMonth > month ? joinedAt.getUTCFullYear() : joinedAt.getUTCFullYear() + 1
  return new Date(Date.UTC(year, birthdayMonth - 1, 1, 10, 0, 0))
}

/** Last instant of the given date's month, used for birthday offers. */
export function endOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - 1)
}

const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: RESTAURANT_TIME_ZONE,
})
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
const time = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: RESTAURANT_TIME_ZONE,
})

/** "Jan 4" */
export function formatShortDate(date: Date): string {
  return shortDate.format(date)
}

/** "January" for month 1 */
export function formatMonth(month: number): string {
  return monthName.format(new Date(Date.UTC(2000, month - 1, 1)))
}

/** "10:00 AM" */
export function formatTime(date: Date): string {
  return time.format(date)
}

/** "+23 days", "+1 day", "" for no offset */
export function formatOffset(offsetMinutes: number): string {
  const days = Math.round(offsetMinutes / (24 * 60))
  if (days === 0) return ''
  return `${days > 0 ? '+' : ''}${days} day${Math.abs(days) === 1 ? '' : 's'}`
}

/** "Just now", "5 min ago", "2 h ago", "Dec 20" relative to `now` */
export function formatRelative(date: Date, now: Date): string {
  const ms = now.getTime() - date.getTime()
  if (ms < 2 * MINUTE_MS) return 'Just now'
  if (ms < 60 * MINUTE_MS) return `${Math.floor(ms / MINUTE_MS)} min ago`
  if (ms < DAY_MS) return `${Math.floor(ms / (60 * MINUTE_MS))} h ago`
  return formatShortDate(date)
}
