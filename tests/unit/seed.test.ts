import { describe, expect, it } from 'vitest'
import { buildSampleGuests } from '@/lib/seed/guests'
import { MENU } from '@/lib/seed/menu'

const now = new Date('2026-12-21T12:00:00Z')
const rows = buildSampleGuests({
  now,
  restaurantId: 'r',
  restaurantName: 'Sinkor Bistro',
  siteUrl: 'https://x.test',
})

describe('sample data', () => {
  it('has 40 guests over the last 60 days, never in the future', () => {
    expect(rows.customers).toHaveLength(40)
    for (const c of rows.customers) {
      const ageDays = (now.getTime() - c.joinedAt.getTime()) / 86_400_000
      expect(ageDays).toBeGreaterThan(0)
      expect(ageDays).toBeLessThanOrEqual(61)
    }
  })

  it('gives the dashboard believable headline numbers', () => {
    const welcome = rows.offers.filter((o) => o.type === 'welcome')
    expect(welcome.filter((o) => o.redeemedAt).length).toBe(27)
    expect(rows.customers.filter((c) => (c.visitCount ?? 1) >= 2).length).toBe(16)
    const avg = rows.ratings.reduce((s, r) => s + r.stars, 0) / rows.ratings.length
    // With Mary's 5 stars the dashboard shows 4.6, as in the mock-up.
    expect(((avg * rows.ratings.length + 5) / (rows.ratings.length + 1)).toFixed(1)).toBe('4.6')
    expect(rows.ratings.filter((r) => r.sentToGoogle).length).toBe(12)
  })

  it('never has a text sent in the future or both sent and cancelled', () => {
    for (const m of rows.messages) {
      if (m.sentAt) expect(m.sentAt.getTime()).toBeLessThanOrEqual(now.getTime())
      expect(Boolean(m.sentAt && m.cancelledAt)).toBe(false)
      if (m.sentAt) expect(m.body).toBeTruthy()
    }
  })

  it('uses unique offer codes and menu ids', () => {
    expect(new Set(rows.offers.map((o) => o.code)).size).toBe(rows.offers.length)
    expect(new Set(MENU.map((m) => m.id)).size).toBe(MENU.length)
  })

  it('is deterministic for the same moment', () => {
    const again = buildSampleGuests({
      now,
      restaurantId: 'r',
      restaurantName: 'Sinkor Bistro',
      siteUrl: 'https://x.test',
    })
    expect(again.offers.map((o) => o.code)).toEqual(rows.offers.map((o) => o.code))
  })
})
