import { sql } from 'drizzle-orm'
import type { Db } from '@/lib/db/client'
import { customer, menuItem, message, offer, rating, restaurant } from '@/lib/db/schema'
import { DEFAULT_OFFER, DEFAULT_TEMPLATES } from '@/lib/loyalty/templates'
import { buildSampleGuests } from './guests'
import { MENU } from './menu'

export const RESTAURANT_NAME = 'Sinkor Bistro'
export const RESTAURANT_SLUG = 'sinkor-bistro'

/**
 * Wipes every table (including all visitors' demo sessions) and loads Sinkor Bistro,
 * its menu and the 40 sample guests. Runs in one transaction: all or nothing.
 */
export async function runSeed(db: Db, opts: { now?: Date; siteUrl: string }) {
  const now = opts.now ?? new Date()
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate table rating, message, offer, customer, menu_item, demo_session, rate_limit, restaurant cascade`,
    )
    const [bistro] = await tx
      .insert(restaurant)
      .values({
        name: RESTAURANT_NAME,
        slug: RESTAURANT_SLUG,
        googleReviewUrl: '/review',
        offerSettings: DEFAULT_OFFER,
        messageTemplates: DEFAULT_TEMPLATES,
      })
      .returning({ id: restaurant.id })

    await tx
      .insert(menuItem)
      .values(MENU.map((item, i) => ({ ...item, restaurantId: bistro.id, sortOrder: i })))

    const rows = buildSampleGuests({
      now,
      restaurantId: bistro.id,
      restaurantName: RESTAURANT_NAME,
      siteUrl: opts.siteUrl,
    })
    await tx.insert(customer).values(rows.customers)
    await tx.insert(offer).values(rows.offers)
    await tx.insert(message).values(rows.messages)
    await tx.insert(rating).values(rows.ratings)
    return { menuItems: MENU.length, guests: rows.customers.length }
  })
}

export async function isSeeded(db: Db): Promise<boolean> {
  const rows = await db.select({ id: restaurant.id }).from(restaurant).limit(1)
  return rows.length > 0
}
