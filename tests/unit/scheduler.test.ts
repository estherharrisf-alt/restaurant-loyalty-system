import { describe, expect, it } from 'vitest'
import { addDays, offerExpiry } from '@/lib/demo/clock'
import { isDue, planTexts, textState } from '@/lib/loyalty/scheduler'
import { DEFAULT_TEMPLATES, renderTemplate } from '@/lib/loyalty/templates'
import { renderText } from '@/lib/loyalty/texts'

const joinedAt = new Date('2026-12-21T14:00:00Z')
const welcomeExpiresAt = offerExpiry(joinedAt, 14)

describe('planTexts', () => {
  it("plans Mary's texts in story order for a January birthday", () => {
    const plan = planTexts({ joinedAt, birthdayMonth: 1, welcomeExpiresAt })
    expect(plan.map((p) => [p.template, p.dueAt.toISOString().slice(0, 10)])).toEqual([
      ['welcome', '2026-12-21'],
      ['reminder', '2026-12-31'],
      ['birthday', '2027-01-01'],
      ['last_chance', '2027-01-02'],
    ])
  })

  it('fires every follow-up with a single 14-day fast-forward', () => {
    const plan = planTexts({ joinedAt, birthdayMonth: 1, welcomeExpiresAt })
    const now = addDays(joinedAt, 14)
    expect(plan.filter((p) => isDue({ ...p, sentAt: null, cancelledAt: null }, now))).toHaveLength(
      4,
    )
  })

  it('skips follow-ups that would land after a short offer expires', () => {
    const plan = planTexts({
      joinedAt,
      birthdayMonth: 6,
      welcomeExpiresAt: offerExpiry(joinedAt, 7),
    })
    expect(plan.map((p) => p.template)).toEqual(['welcome', 'birthday'])
  })

  it('adds the bring-a-friend text only when referrals are on', () => {
    const plan = planTexts({ joinedAt, birthdayMonth: 6, welcomeExpiresAt, includeReferral: true })
    expect(plan.find((p) => p.template === 'referral')?.dueAt).toEqual(addDays(joinedAt, 5))
  })
})

describe('firing rules', () => {
  const dueAt = addDays(joinedAt, 10)
  it('fires only unsent, uncancelled texts that are due', () => {
    expect(isDue({ dueAt, sentAt: null, cancelledAt: null }, addDays(joinedAt, 9))).toBe(false)
    expect(isDue({ dueAt, sentAt: null, cancelledAt: null }, dueAt)).toBe(true)
    expect(isDue({ dueAt, sentAt: dueAt, cancelledAt: null }, addDays(joinedAt, 11))).toBe(false)
    expect(isDue({ dueAt, sentAt: null, cancelledAt: joinedAt }, addDays(joinedAt, 11))).toBe(false)
  })

  it('reports a state for the dashboard badge', () => {
    expect(textState({ sentAt: dueAt, cancelledAt: null })).toBe('sent')
    expect(textState({ sentAt: null, cancelledAt: dueAt })).toBe('cancelled')
    expect(textState({ sentAt: null, cancelledAt: null })).toBe('scheduled')
  })
})

describe('text bodies', () => {
  it('render the day-10 reminder like the mock-up', () => {
    const body = renderText(
      'reminder',
      {
        templates: DEFAULT_TEMPLATES,
        restaurantName: 'Sinkor Bistro',
        firstName: 'Mary',
        birthdayMonth: 1,
        referralLink: 'https://example.test/r/mary-abc',
        welcomeCode: 'MJ-7K24',
        welcomeExpiresAt,
      },
      addDays(joinedAt, 10),
    )
    expect(body).toBe(
      'Hi Mary, your free appetizer at Sinkor Bistro expires in 4 days. Show code MJ-7K24 on your next visit.',
    )
  })

  it('drop unknown placeholders instead of showing braces', () => {
    expect(renderTemplate('Hi {firstName} {nope}!', { firstName: 'Mary' })).toBe('Hi Mary !')
  })
})
