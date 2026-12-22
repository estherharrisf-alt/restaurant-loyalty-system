import type { Customer, Offer, Rating } from '@/lib/db/schema'
import { calendarDaysBetween, daysLeft, isExpired } from '@/lib/demo/clock'

// Pure dashboard maths and labels (no database access), shared by pages and tests.

export type GuestRow = {
  guest: Customer
  welcome: Offer | undefined
  latestRating: Rating | undefined
  /** Joined in this visitor's demo (shown with a NEW badge). */
  isNew: boolean
}

export type OwnerData = { rows: GuestRow[]; ratings: (Rating & { firstName: string })[] }

export type HeadlineStats = {
  joined: number
  joinedToday: number
  redeemed: number
  redeemedPct: number
  cameBack: number
  returnPct: number
  averageRating: number | null
  sentToGoogle: number
}

const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100))

export function headlineStats({ rows, ratings }: OwnerData, now: Date): HeadlineStats {
  const joined = rows.length
  const redeemed = rows.filter((r) => r.welcome?.redeemedAt).length
  const cameBack = rows.filter((r) => r.guest.visitCount >= 2).length
  const latest = rows.flatMap((r) => (r.latestRating ? [r.latestRating] : []))
  return {
    joined,
    joinedToday: rows.filter((r) => calendarDaysBetween(r.guest.joinedAt, now) === 0).length,
    redeemed,
    redeemedPct: pct(redeemed, rows.filter((r) => r.welcome).length),
    cameBack,
    returnPct: pct(cameBack, joined),
    averageRating:
      latest.length === 0 ? null : latest.reduce((sum, r) => sum + r.stars, 0) / latest.length,
    sentToGoogle: ratings.filter((r) => r.sentToGoogle).length,
  }
}

/** "MJ-7K24 · active", "Active · 12 days", "Redeemed", "Expired" */
export function offerStatus(row: GuestRow, now: Date): string {
  const w = row.welcome
  if (!w) return '-'
  if (w.redeemedAt) return 'Redeemed'
  if (isExpired(w.expiresAt, now)) return 'Expired'
  if (row.isNew) return `${w.code} · active`
  const left = daysLeft(w.expiresAt, now)
  return left === 0 ? 'Active · last day' : `Active · ${left} day${left === 1 ? '' : 's'}`
}

/** "5 stars", "3 stars, private", "Not rated" */
export function ratingLabel(r: Rating | undefined): string {
  if (!r) return 'Not rated'
  const stars = `${r.stars} star${r.stars === 1 ? '' : 's'}`
  return r.feedback && !r.sentToGoogle ? `${stars}, private` : stars
}

/** The most recent guest who joined in this visitor's demo (usually Mary). */
export function currentGuest(data: OwnerData): GuestRow | undefined {
  return data.rows.find((r) => r.isNew)
}
