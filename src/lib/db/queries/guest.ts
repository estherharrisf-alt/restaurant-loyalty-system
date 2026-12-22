import { and, asc, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import {
  customer,
  demoSession,
  message,
  offer,
  rating,
  type Customer,
  type DemoSession,
  type Message,
  type Offer,
  type Rating,
} from '@/lib/db/schema'
import { offerExpiry } from '@/lib/demo/clock'
import { makeOfferCode, makeReferralCode, REFERRAL_PATTERN } from '@/lib/loyalty/codes'
import { planTexts } from '@/lib/loyalty/scheduler'
import { referralLink, renderText } from '@/lib/loyalty/texts'
import { siteUrl } from '@/lib/site'
import { effectiveOffer, effectiveTemplates, getRestaurant } from './restaurant'

export type JoinInput = {
  firstName: string
  phone: string
  birthdayMonth: number
  table: number
  /** Referral code of the guest who shared the link, if any. */
  ref?: string
}

/** Days a referral reward (a free drink) stays valid. */
export const REFERRAL_REWARD_DAYS = 30

/** Digits only, so "+231 77 000 1234" and "231770001234" are the same guest. */
export function phoneKey(phone: string): string {
  return phone.replace(/\D/g, '')
}

/** Retries a unique-code insert a few times; collisions are rare but possible. */
async function insertWithUniqueCode<T>(make: () => string, insert: (code: string) => Promise<T>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await insert(make())
    } catch (error) {
      const isUniqueViolation =
        typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
      if (!isUniqueViolation || attempt >= 4) throw error
    }
  }
}

/**
 * Adds a guest to the visitor's demo session: customer row, welcome offer and the
 * planned texts (the welcome text is sent at once). A phone number that already joined
 * in this session gets the existing guest back.
 */
export async function joinGuest(
  session: DemoSession,
  now: Date,
  input: JoinInput,
): Promise<{ customerId: string; existing: boolean }> {
  const r = await getRestaurant()
  const offerSettings = effectiveOffer(r, session)
  const templates = effectiveTemplates(r, session)

  return db.transaction(async (tx) => {
    // Serialise joins per demo session so a double-tapped submit can't create two guests.
    await tx
      .select({ id: demoSession.id })
      .from(demoSession)
      .where(eq(demoSession.id, session.id))
      .for('update')
    const existing = await tx
      .select({ id: customer.id, phone: customer.phone })
      .from(customer)
      .where(eq(customer.sessionId, session.id))
    const match = existing.find((c) => phoneKey(c.phone) === phoneKey(input.phone))
    if (match) return { customerId: match.id, existing: true }

    // Only a guest from this same demo can earn a referral reward (sample data stays shared).
    const [referrer] = input.ref
      ? await tx
          .select()
          .from(customer)
          .where(and(eq(customer.referralCode, input.ref), eq(customer.sessionId, session.id)))
      : []

    const [guest] = await insertWithUniqueCode(
      () => makeReferralCode(input.firstName),
      (code) =>
        tx
          .insert(customer)
          .values({
            restaurantId: r.id,
            sessionId: session.id,
            firstName: input.firstName,
            phone: input.phone,
            birthdayMonth: input.birthdayMonth,
            joinedAt: now,
            tableNumber: input.table,
            visitCount: 1,
            referralCode: code,
            referredBy: referrer?.id ?? null,
          })
          .returning(),
    )

    const expiresAt = offerExpiry(now, offerSettings.validityDays)
    const [welcome] = await insertWithUniqueCode(
      () => makeOfferCode(input.firstName),
      (code) =>
        tx
          .insert(offer)
          .values({
            customerId: guest.id,
            sessionId: session.id,
            code,
            type: 'welcome',
            title: offerSettings.title,
            createdAt: now,
            expiresAt,
          })
          .returning(),
    )

    if (referrer) {
      await insertWithUniqueCode(
        () => makeOfferCode(referrer.firstName),
        (code) =>
          tx.insert(offer).values({
            customerId: referrer.id,
            sessionId: session.id,
            code,
            type: 'referral',
            title: 'Free drink',
            createdAt: now,
            expiresAt: offerExpiry(now, REFERRAL_REWARD_DAYS),
          }),
      )
    }

    const ctx = {
      templates,
      restaurantName: r.name,
      firstName: guest.firstName,
      birthdayMonth: guest.birthdayMonth,
      referralLink: referralLink(siteUrl(), guest.referralCode),
      welcomeCode: welcome.code,
      welcomeExpiresAt: welcome.expiresAt,
    }
    const plan = planTexts({
      joinedAt: now,
      birthdayMonth: input.birthdayMonth,
      welcomeExpiresAt: expiresAt,
      includeReferral: true,
    })
    await tx.insert(message).values(
      plan.map((p) => {
        const sendNow = p.template === 'welcome'
        return {
          customerId: guest.id,
          sessionId: session.id,
          template: p.template,
          dueAt: p.dueAt,
          sentAt: sendNow ? now : null,
          body: sendNow ? renderText(p.template, ctx, now) : null,
        }
      }),
    )
    return { customerId: guest.id, existing: false }
  })
}

export type GuestState = {
  guest: Customer
  welcome: Offer
  offers: Offer[]
  texts: Message[]
  latestRating: Rating | null
}

/** Everything the customer phone shows. Null if the guest isn't part of this session. */
export async function getGuestState(
  sessionId: string,
  customerId: string,
): Promise<GuestState | null> {
  const [guest] = await db
    .select()
    .from(customer)
    .where(and(eq(customer.id, customerId), eq(customer.sessionId, sessionId)))
  if (!guest) return null
  const [offers, texts, ratings] = await Promise.all([
    db.select().from(offer).where(eq(offer.customerId, guest.id)).orderBy(asc(offer.createdAt)),
    db
      .select()
      .from(message)
      .where(and(eq(message.customerId, guest.id), isNotNull(message.sentAt)))
      .orderBy(asc(message.sentAt)),
    db
      .select()
      .from(rating)
      .where(eq(rating.customerId, guest.id))
      .orderBy(desc(rating.createdAt))
      .limit(1),
  ])
  const welcome = offers.find((o) => o.type === 'welcome')
  if (!welcome) return null
  return { guest, welcome, offers, texts, latestRating: ratings[0] ?? null }
}

/** Saves the guest's rating for this visit; tapping a different star updates it. */
export async function saveRating(
  guestId: string,
  sessionId: string,
  now: Date,
  data: { stars: number; feedback?: string | null; sentToGoogle?: boolean },
) {
  await db.transaction(async (tx) => {
    const [latest] = await tx
      .select({ id: rating.id })
      .from(rating)
      .where(and(eq(rating.customerId, guestId), eq(rating.sessionId, sessionId)))
      .orderBy(desc(rating.createdAt))
      .limit(1)
    const values = {
      stars: data.stars,
      ...(data.feedback !== undefined && { feedback: data.feedback }),
      ...(data.sentToGoogle !== undefined && { sentToGoogle: data.sentToGoogle }),
    }
    if (latest) {
      await tx.update(rating).set(values).where(eq(rating.id, latest.id))
    } else {
      await tx.insert(rating).values({ customerId: guestId, sessionId, createdAt: now, ...values })
    }
  })
}

/** Texts still waiting to go out for a guest (used for the "more texts coming" hint). */
export async function countScheduledTexts(guestId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(message)
    .where(
      and(eq(message.customerId, guestId), isNull(message.sentAt), isNull(message.cancelledAt)),
    )
  return row?.n ?? 0
}

/** First name of the guest whose referral link was used, for the "invited by" note. */
export async function referrerName(ref: string): Promise<string | null> {
  if (!REFERRAL_PATTERN.test(ref)) return null
  const [row] = await db
    .select({ firstName: customer.firstName })
    .from(customer)
    .where(eq(customer.referralCode, ref))
  return row?.firstName ?? null
}
