import { cookies } from 'next/headers'
import { getGuestState, type GuestState } from '@/lib/db/queries/guest'
import { effectiveOffer, getRestaurant } from '@/lib/db/queries/restaurant'
import type { OfferSettings, Restaurant } from '@/lib/db/schema'
import { fireDueTexts } from '@/lib/loyalty/fire'
import { getDemoContext, type DemoContext } from './session'

/** Which guest this browser is showing on the customer phone (set when they join). */
export const GUEST_COOKIE = 'cl_guest'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function setGuestCookie(customerId: string) {
  ;(await cookies()).set(GUEST_COOKIE, customerId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function guestIdFromCookie(): Promise<string | null> {
  const id = (await cookies()).get(GUEST_COOKIE)?.value
  return id && UUID.test(id) ? id : null
}

export type GuestContext = DemoContext & {
  state: GuestState
  restaurant: Restaurant
  offerSettings: OfferSettings
}

/**
 * The visitor's demo clock plus their guest's offers and texts, after sending any texts
 * that have fallen due. Null when this browser hasn't joined yet (or after a reset).
 */
export async function getGuestContext(): Promise<GuestContext | null> {
  const guestId = await guestIdFromCookie()
  if (!guestId) return null
  const [ctx, restaurant] = await Promise.all([getDemoContext(), getRestaurant()])
  await fireDueTexts(ctx.session, ctx.now, restaurant)
  const state = await getGuestState(ctx.session.id, guestId)
  if (!state) return null
  return { ...ctx, state, restaurant, offerSettings: effectiveOffer(restaurant, ctx.session) }
}
