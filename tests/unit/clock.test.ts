import { describe, expect, it } from 'vitest'
import {
  addDays,
  birthdayTextDue,
  daysLeft,
  demoNow,
  formatOffset,
  formatShortDate,
  isExpired,
  offerExpiry,
} from '@/lib/demo/clock'

const joined = new Date('2026-12-21T14:00:00Z')
const expires = offerExpiry(joined, 14)

describe('expiry and countdown', () => {
  it('runs to the end of the 14th day: Jan 4, 14 days left', () => {
    expect(expires.toISOString()).toBe('2027-01-04T23:59:59.999Z')
    expect(formatShortDate(expires)).toBe('Jan 4')
    expect(daysLeft(expires, joined)).toBe(14)
  })

  it('counts calendar days down as the demo clock moves', () => {
    expect(daysLeft(expires, addDays(joined, 10))).toBe(4)
    expect(daysLeft(expires, addDays(joined, 12))).toBe(2)
    expect(daysLeft(expires, addDays(joined, 14))).toBe(0)
  })

  it('is still valid after a 14-day fast-forward, expired the next day', () => {
    expect(isExpired(expires, addDays(joined, 14))).toBe(false)
    expect(isExpired(expires, addDays(joined, 15))).toBe(true)
    expect(daysLeft(expires, addDays(joined, 15))).toBe(0)
  })

  it('applies the per-session clock offset', () => {
    expect(demoNow(joined, 24 * 60).toISOString()).toBe(addDays(joined, 1).toISOString())
    expect(formatOffset(23 * 24 * 60)).toBe('+23 days')
    expect(formatOffset(24 * 60)).toBe('+1 day')
    expect(formatOffset(0)).toBe('')
  })
})

describe('birthday text date', () => {
  it('is the 1st of the birthday month at 10:00', () => {
    expect(birthdayTextDue(joined, 1).toISOString()).toBe('2027-01-01T10:00:00.000Z')
    expect(birthdayTextDue(joined, 6).toISOString()).toBe('2027-06-01T10:00:00.000Z')
    expect(birthdayTextDue(new Date('2026-03-10T12:00:00Z'), 7).toISOString()).toBe(
      '2026-07-01T10:00:00.000Z',
    )
  })

  it('is the next day when the guest joins in their birthday month', () => {
    expect(birthdayTextDue(joined, 12).toISOString()).toBe('2026-12-22T14:00:00.000Z')
  })
})
