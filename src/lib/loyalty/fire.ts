import { and, eq, inArray, isNull, lte } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import { customer, message, offer, type DemoSession, type Restaurant } from '@/lib/db/schema'
import { effectiveTemplates, getRestaurant } from '@/lib/db/queries/restaurant'
import { endOfMonth } from '@/lib/demo/clock'
import { siteUrl } from '@/lib/site'
import { makeBirthdayCode } from './codes'
import { referralLink, renderText } from './texts'

/**
 * Sends every text in the visitor's session that the demo clock has passed.
 * There is no background worker: this runs on each poll and clock change. Rows are
 * locked with SKIP LOCKED so two polls at once never send a text twice.
 * Returns how many texts went out.
 */
export async function fireDueTexts(
  session: DemoSession,
  now: Date,
  restaurant?: Restaurant,
): Promise<number> {
  const r = restaurant ?? (await getRestaurant())
  const templates = effectiveTemplates(r, session)

  return db.transaction(async (tx) => {
    const due = await tx
      .select({ message, customer })
      .from(message)
      .innerJoin(customer, eq(message.customerId, customer.id))
      .where(
        and(
          eq(message.sessionId, session.id),
          isNull(message.sentAt),
          isNull(message.cancelledAt),
          lte(message.dueAt, now),
        ),
      )
      .orderBy(message.dueAt)
      .for('update', { of: message, skipLocked: true })
    if (due.length === 0) return 0

    const customerIds = [...new Set(due.map((d) => d.customer.id))]
    const welcomeOffers = await tx
      .select()
      .from(offer)
      .where(and(inArray(offer.customerId, customerIds), eq(offer.type, 'welcome')))
    const welcomeFor = new Map(welcomeOffers.map((o) => [o.customerId, o]))

    for (const { message: text, customer: guest } of due) {
      const welcome = welcomeFor.get(guest.id)
      if (!welcome) continue
      // Texts carry the date they were due, so the thread reads "Dec 31 · day 10".
      const sentAt = text.dueAt
      let birthdayCode: string | undefined
      if (text.template === 'birthday') {
        birthdayCode = makeBirthdayCode(welcome.code)
        await tx.insert(offer).values({
          customerId: guest.id,
          sessionId: session.id,
          code: birthdayCode,
          type: 'birthday',
          title: 'Free dessert',
          createdAt: sentAt,
          expiresAt: endOfMonth(sentAt),
        })
      }
      const body = renderText(
        text.template,
        {
          templates,
          restaurantName: r.name,
          firstName: guest.firstName,
          birthdayMonth: guest.birthdayMonth,
          referralLink: referralLink(siteUrl(), guest.referralCode),
          welcomeCode: welcome.code,
          welcomeExpiresAt: welcome.expiresAt,
          birthdayCode,
        },
        sentAt,
      )
      await tx.update(message).set({ sentAt, body }).where(eq(message.id, text.id))
    }
    return due.length
  })
}
