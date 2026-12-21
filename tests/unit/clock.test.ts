import { describe, expect, it } from 'vitest'
import {
  addDays,
  birthdayTextDue,
  daysLeft,
  demoNow,
  formatOffset,
  formatShortDate,
  isExpired,
} from '@/lib/demo/clock'

const joined = new Date('2026-12-21T14:00:00Z')
const expires = addDays(joined, 14)

describe('expiry and countdown', () => {
  it('starts at 14 days and expires on Jan 4', () => {
    expect(daysLeft(expires, joined)).toBe(14)
    expect(formatShortDate(expires)).toBe('Jan 4')
  })

  it('counts down as the demo clock moves', () => {
    expect(daysLeft(expires, addDays(joined, 10))).toBe(4)
    expect(daysLeft(expires, addDays(joined, 13.5))).toBe(1)
    expect(daysLeft(expires, addDays(joined, 14))).toBe(0)
    expect(isExpired(expires, addDays(joined, 13.99))).toBe(false)
    expect(isExpired(expires, addDays(joined, 14))).toBe(true)
  })

  it('applies the per-session clock offset', () => {
    expect(demoNow(joined, 14 * 24 * 60).toISOString()).toBe(expires.toISOString())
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
