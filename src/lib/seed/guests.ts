import { randomUUID } from 'node:crypto'
import type { customer, message, offer, rating } from '@/lib/db/schema'
import { DAY_MS, endOfMonth, offerExpiry } from '@/lib/demo/clock'
import { makeBirthdayCode, makeOfferCode, makeReferralCode } from '@/lib/loyalty/codes'
import { CANCEL_ON_REDEEM, planTexts } from '@/lib/loyalty/scheduler'
import { DEFAULT_OFFER, DEFAULT_TEMPLATES } from '@/lib/loyalty/templates'
import { referralLink, renderText } from '@/lib/loyalty/texts'
import { randInt, seededRng } from './rng'

type GuestSpec = {
  name: string
  daysAgo: number
  table: number
  visits: number
  redeemedAfterDays: number | null
  stars: number | null
  google?: boolean
  feedback?: string
}

// The five most recent guests match the dashboard mock-up.
const RECENT: GuestSpec[] = [
  { name: 'Kebeh', daysAgo: 1, table: 2, visits: 3, redeemedAfterDays: 0, stars: 5, google: true },
  { name: 'Emmanuel', daysAgo: 2, table: 7, visits: 1, redeemedAfterDays: null, stars: 4 },
  { name: 'Musu', daysAgo: 4, table: 1, visits: 2, redeemedAfterDays: 2, stars: 5, google: true },
  {
    name: 'James',
    daysAgo: 6,
    table: 5,
    visits: 1,
    redeemedAfterDays: null,
    stars: 3,
    feedback: 'The jollof was lovely but it arrived a bit cold.',
  },
  { name: 'Fatu', daysAgo: 9, table: 3, visits: 4, redeemedAfterDays: 3, stars: 5, google: true },
]

const OLDER_NAMES = [
  'Kollie',
  'Massa',
  'Tamba',
  'Comfort',
  'Joseph',
  'Patience',
  'Moses',
  'Ruth',
  'Prince',
  'Hawa',
  'Samuel',
  'Mercy',
  'Abraham',
  'Gbessay',
  'Siaffa',
  'Korto',
  'Varney',
  'Yassah',
  'Momo',
  'Nyema',
  'Boima',
  'Precious',
  'Saye',
  'Garmai',
  'Jallah',
  'Wleh',
  'Oretha',
  'Sumo',
  'Deddeh',
  'Flomo',
  'Josephine',
  'Alieu',
  'Christiana',
  'Mamie',
  'Dekontee',
]

// Ratings for the 35 older guests: 22 five-star, 5 four-star, one 3, one 2, six unrated.
const OLDER_STARS = [
  5,
  4,
  4,
  5,
  5,
  null,
  5,
  5,
  5,
  3,
  5,
  4,
  5,
  null,
  5,
  5,
  5,
  5,
  2,
  5,
  null,
  5,
  4,
  5,
  5,
  null,
  5,
  5,
  5,
  4,
  5,
  null,
  5,
  5,
  null,
]
const LOW_FEEDBACK: Record<number, string> = {
  2: 'The music was too loud to hold a conversation.',
  3: 'The burger was good but the fries were soggy.',
}
// Which older guests redeemed (24) and came back (13): returning guests always redeemed.
const OLDER_RETURNED = new Set([0, 2, 4, 6, 9, 11, 14, 17, 20, 23, 26, 29, 32])
const OLDER_REDEEMED = new Set([...OLDER_RETURNED, 1, 3, 7, 10, 13, 16, 19, 22, 25, 27, 31])
const OLDER_GOOGLE = new Set([0, 3, 6, 8, 12, 15, 18, 21, 24, 26])

function olderSpecs(rng: () => number): GuestSpec[] {
  return OLDER_NAMES.map((name, i) => {
    const stars = OLDER_STARS[i]
    const returned = OLDER_RETURNED.has(i)
    return {
      name,
      daysAgo: 10 + Math.floor((i * 50) / OLDER_NAMES.length) + randInt(rng, 0, 1),
      table: randInt(rng, 1, 8),
      visits: returned ? randInt(rng, 2, 5) : 1,
      redeemedAfterDays: OLDER_REDEEMED.has(i) ? randInt(rng, 0, 9) : null,
      stars,
      google: OLDER_GOOGLE.has(i) && stars !== null && stars >= 4,
      feedback: stars !== null ? LOW_FEEDBACK[stars] : undefined,
    }
  })
}

export type SeedRows = {
  customers: (typeof customer.$inferInsert)[]
  offers: (typeof offer.$inferInsert)[]
  messages: (typeof message.$inferInsert)[]
  ratings: (typeof rating.$inferInsert)[]
}

/**
 * Builds the 40 shared sample guests relative to `now`, with their offers, texts and
 * ratings. Deterministic for a given `now`.
 */
export function buildSampleGuests(opts: {
  now: Date
  restaurantId: string
  restaurantName: string
  siteUrl: string
}): SeedRows {
  const { now, restaurantId, restaurantName, siteUrl } = opts
  const rng = seededRng(20261221)
  const rows: SeedRows = { customers: [], offers: [], messages: [], ratings: [] }
  const usedCodes = new Set<string>()
  const uniqueCode = (make: () => string) => {
    let code = make()
    while (usedCodes.has(code)) code = make()
    usedCodes.add(code)
    return code
  }

  for (const spec of [...RECENT, ...olderSpecs(rng)]) {
    const id = randomUUID()
    const joinedAt = new Date(
      now.getTime() - spec.daysAgo * DAY_MS - randInt(rng, 0, 9) * 3_600_000,
    )
    const birthdayMonth = randInt(rng, 1, 12)
    const referralCode = makeReferralCode(spec.name, rng)
    rows.customers.push({
      id,
      restaurantId,
      sessionId: null,
      firstName: spec.name,
      phone: `+231 ${rng() < 0.5 ? '77' : '88'} ${randInt(rng, 100, 999)} ${randInt(rng, 1000, 9999)}`,
      birthdayMonth,
      joinedAt,
      tableNumber: spec.table,
      visitCount: spec.visits,
      referralCode,
    })

    const welcomeCode = uniqueCode(() => makeOfferCode(spec.name, rng))
    const welcomeExpiresAt = offerExpiry(joinedAt, DEFAULT_OFFER.validityDays)
    const redeemedAt =
      spec.redeemedAfterDays === null
        ? null
        : new Date(
            Math.min(
              now.getTime() - 3_600_000,
              joinedAt.getTime() + spec.redeemedAfterDays * DAY_MS + 3_600_000,
            ),
          )
    rows.offers.push({
      customerId: id,
      sessionId: null,
      code: welcomeCode,
      type: 'welcome',
      title: DEFAULT_OFFER.title,
      createdAt: joinedAt,
      expiresAt: welcomeExpiresAt,
      redeemedAt,
    })

    const ctx = {
      templates: DEFAULT_TEMPLATES,
      restaurantName,
      firstName: spec.name,
      birthdayMonth,
      referralLink: referralLink(siteUrl, referralCode),
      welcomeCode,
      welcomeExpiresAt,
      birthdayCode: undefined as string | undefined,
    }
    for (const planned of planTexts({ joinedAt, birthdayMonth, welcomeExpiresAt })) {
      const cancelled =
        redeemedAt !== null &&
        CANCEL_ON_REDEEM.includes(planned.template) &&
        planned.dueAt > redeemedAt
      const sent = !cancelled && planned.dueAt <= now
      if (sent && planned.template === 'birthday') {
        ctx.birthdayCode = uniqueCode(() => makeBirthdayCode(welcomeCode, rng))
        rows.offers.push({
          customerId: id,
          sessionId: null,
          code: ctx.birthdayCode,
          type: 'birthday',
          title: 'Free dessert',
          createdAt: planned.dueAt,
          expiresAt: endOfMonth(planned.dueAt),
          redeemedAt: null,
        })
      }
      rows.messages.push({
        customerId: id,
        sessionId: null,
        template: planned.template,
        dueAt: planned.dueAt,
        sentAt: sent ? planned.dueAt : null,
        cancelledAt: cancelled ? redeemedAt : null,
        body: sent ? renderText(planned.template, ctx, planned.dueAt) : null,
      })
    }

    if (spec.stars !== null) {
      rows.ratings.push({
        customerId: id,
        sessionId: null,
        stars: spec.stars,
        feedback: spec.feedback ?? null,
        sentToGoogle: spec.google ?? false,
        createdAt: new Date(Math.min(now.getTime() - 60_000, joinedAt.getTime() + 5_400_000)),
      })
    }
  }
  return rows
}
