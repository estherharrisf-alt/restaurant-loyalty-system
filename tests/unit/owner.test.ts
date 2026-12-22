import { describe, expect, it } from 'vitest'
import type { Customer, Offer, Rating } from '@/lib/db/schema'
import { addDays, offerExpiry } from '@/lib/demo/clock'
import {
  headlineStats,
  offerStatus,
  ratingLabel,
  type GuestRow,
  type OwnerData,
} from '@/lib/owner/stats'
import { settingsSchema } from '@/lib/validation'
import { DEFAULT_OFFER, DEFAULT_TEMPLATES } from '@/lib/loyalty/templates'

const now = new Date('2026-12-21T15:00:00Z')

function row(opts: {
  name: string
  joinedDaysAgo: number
  visits?: number
  redeemed?: boolean
  stars?: number
  feedback?: string
  google?: boolean
  isNew?: boolean
}): GuestRow {
  const joinedAt = addDays(now, -opts.joinedDaysAgo)
  const guest = {
    id: opts.name,
    firstName: opts.name,
    joinedAt,
    visitCount: opts.visits ?? 1,
    tableNumber: 4,
  } as Customer
  const welcome = {
    code: 'MJ-7K24',
    createdAt: joinedAt,
    expiresAt: offerExpiry(joinedAt, 14),
    redeemedAt: opts.redeemed ? now : null,
  } as Offer
  const latestRating = opts.stars
    ? ({
        stars: opts.stars,
        feedback: opts.feedback ?? null,
        sentToGoogle: opts.google ?? false,
      } as Rating)
    : undefined
  return { guest, welcome, latestRating, isNew: opts.isNew ?? false }
}

describe('headline numbers', () => {
  const rows = [
    row({ name: 'Mary', joinedDaysAgo: 0, stars: 5, google: true, isNew: true }),
    row({ name: 'Kebeh', joinedDaysAgo: 1, visits: 3, redeemed: true, stars: 5, google: true }),
    row({ name: 'James', joinedDaysAgo: 6, stars: 3, feedback: 'Cold jollof' }),
    row({ name: 'Fatu', joinedDaysAgo: 30, visits: 2, redeemed: true }),
  ]
  const data: OwnerData = {
    rows,
    ratings: rows.flatMap((r) =>
      r.latestRating ? [{ ...r.latestRating, firstName: r.guest.firstName }] : [],
    ),
  }

  it('counts joins, redemptions, returns and ratings like the dashboard mock-up', () => {
    expect(headlineStats(data, now)).toEqual({
      joined: 4,
      joinedToday: 1,
      redeemed: 2,
      redeemedPct: 50,
      cameBack: 2,
      returnPct: 50,
      averageRating: 13 / 3,
      sentToGoogle: 2,
    })
  })

  it('handles an empty list', () => {
    expect(headlineStats({ rows: [], ratings: [] }, now).averageRating).toBeNull()
  })
})

describe('table labels', () => {
  it('shows the code for your own guests and days left for sample guests', () => {
    expect(offerStatus(row({ name: 'Mary', joinedDaysAgo: 0, isNew: true }), now)).toBe(
      'MJ-7K24 · active',
    )
    expect(offerStatus(row({ name: 'Emmanuel', joinedDaysAgo: 2 }), now)).toBe('Active · 12 days')
    expect(offerStatus(row({ name: 'Kebeh', joinedDaysAgo: 1, redeemed: true }), now)).toBe(
      'Redeemed',
    )
    expect(offerStatus(row({ name: 'Old', joinedDaysAgo: 20 }), now)).toBe('Expired')
  })

  it('marks private low ratings', () => {
    expect(
      ratingLabel(row({ name: 'J', joinedDaysAgo: 1, stars: 3, feedback: 'x' }).latestRating),
    ).toBe('3 stars, private')
    expect(ratingLabel(undefined)).toBe('Not rated')
  })
})

describe('offer and text settings', () => {
  const valid = { ...DEFAULT_OFFER, ...DEFAULT_TEMPLATES }

  it('accepts the defaults', () => {
    expect(settingsSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects unknown placeholders, empty texts and silly validity', () => {
    expect(
      settingsSchema.safeParse({ ...valid, reminder: 'Hi {name}, come back soon!' }).success,
    ).toBe(false)
    expect(settingsSchema.safeParse({ ...valid, welcome: 'Hi' }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...valid, validityDays: 0 }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...valid, validityDays: 61 }).success).toBe(false)
  })
})
