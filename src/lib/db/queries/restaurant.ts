import { asc } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import {
  menuItem,
  restaurant,
  type DemoSession,
  type MenuItem,
  type MessageTemplates,
  type OfferSettings,
  type Restaurant,
} from '@/lib/db/schema'

/** The demo has exactly one restaurant (multi-restaurant is out of scope). */
export async function getRestaurant(): Promise<Restaurant> {
  const [row] = await db.select().from(restaurant).limit(1)
  if (!row) throw new Error('No restaurant found. Run `pnpm db:seed`.')
  return row
}

export async function getMenu(): Promise<MenuItem[]> {
  return db.select().from(menuItem).orderBy(asc(menuItem.sortOrder))
}

/** The restaurant's offer with the visitor's own edits from the owner screen applied. */
export function effectiveOffer(r: Restaurant, session: DemoSession): OfferSettings {
  return { ...r.offerSettings, ...session.settings.offer }
}

export function effectiveTemplates(r: Restaurant, session: DemoSession): MessageTemplates {
  return { ...r.messageTemplates, ...session.settings.templates }
}
