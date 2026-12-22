import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import {
  customer,
  message,
  offer,
  rating,
  type Customer,
  type Message,
  type Offer,
  type Rating,
} from '@/lib/db/schema'
import type { OwnerData } from '@/lib/owner/stats'

/** What the owner sees: the shared sample guests plus the visitor's own guests. */
const inScope = (col: typeof customer.sessionId, sessionId: string) =>
  or(isNull(col), eq(col, sessionId))

/** All guests the owner can see, newest first, with their welcome offer and latest rating. */
export async function loadOwnerData(sessionId: string): Promise<OwnerData> {
  const guests = await db
    .select()
    .from(customer)
    .where(inScope(customer.sessionId, sessionId))
    .orderBy(desc(customer.joinedAt))
  const ids = guests.map((g) => g.id)
  if (ids.length === 0) return { rows: [], ratings: [] }
  const [offers, ratings] = await Promise.all([
    db
      .select()
      .from(offer)
      .where(and(inArray(offer.customerId, ids), eq(offer.type, 'welcome'))),
    db.select().from(rating).where(inArray(rating.customerId, ids)).orderBy(desc(rating.createdAt)),
  ])
  const welcomeBy = new Map(offers.map((o) => [o.customerId, o]))
  const latestBy = new Map<string, Rating>()
  for (const r of ratings) if (!latestBy.has(r.customerId)) latestBy.set(r.customerId, r)
  const nameBy = new Map(guests.map((g) => [g.id, g.firstName]))

  return {
    rows: guests.map((g) => ({
      guest: g,
      welcome: welcomeBy.get(g.id),
      latestRating: latestBy.get(g.id),
      isNew: g.sessionId === sessionId,
    })),
    ratings: ratings.map((r) => ({ ...r, firstName: nameBy.get(r.customerId) ?? 'Guest' })),
  }
}

export async function guestTexts(customerId: string): Promise<Message[]> {
  return db
    .select()
    .from(message)
    .where(eq(message.customerId, customerId))
    .orderBy(asc(message.dueAt))
}

export type GuestDetail = {
  guest: Customer
  offers: Offer[]
  texts: Message[]
  ratings: Rating[]
  isNew: boolean
  referredBy: string | null
}

/** One guest's full history, if the owner can see them. */
export async function guestDetail(
  sessionId: string,
  customerId: string,
): Promise<GuestDetail | null> {
  const [guest] = await db
    .select()
    .from(customer)
    .where(and(eq(customer.id, customerId), inScope(customer.sessionId, sessionId)))
  if (!guest) return null
  const [offers, texts, ratings] = await Promise.all([
    db.select().from(offer).where(eq(offer.customerId, guest.id)).orderBy(asc(offer.createdAt)),
    guestTexts(guest.id),
    db.select().from(rating).where(eq(rating.customerId, guest.id)).orderBy(desc(rating.createdAt)),
  ])
  const [referrer] = guest.referredBy
    ? await db
        .select({ firstName: customer.firstName })
        .from(customer)
        .where(eq(customer.id, guest.referredBy))
    : []
  return {
    guest,
    offers,
    texts,
    ratings,
    isNew: guest.sessionId === sessionId,
    referredBy: referrer?.firstName ?? null,
  }
}
