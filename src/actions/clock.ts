'use server'

import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { refresh } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db/client'
import { customer } from '@/lib/db/schema'
import { demoNow } from '@/lib/demo/clock'
import { GUEST_COOKIE } from '@/lib/demo/cookies'
import { getDemoContext, setClockOffset } from '@/lib/demo/session'
import { fireDueTexts } from '@/lib/loyalty/fire'

const daysSchema = z.union([z.literal(1), z.literal(7), z.literal(14)])

/** Moves the visitor's demo clock forward and sends any texts that fall due. */
export async function advanceClock(days: number) {
  const step = daysSchema.parse(days)
  const { session } = await getDemoContext()
  const offset = session.clockOffsetMinutes + step * 24 * 60
  await setClockOffset(session.id, offset)
  await fireDueTexts({ ...session, clockOffsetMinutes: offset }, demoNow(new Date(), offset))
  refresh()
}

/**
 * Restarts the visitor's story: their guests (with offers, texts and ratings) are
 * deleted and the clock goes back to today. Template edits are kept.
 */
export async function resetDemo() {
  const { session } = await getDemoContext()
  await db.delete(customer).where(eq(customer.sessionId, session.id))
  await setClockOffset(session.id, 0)
  ;(await cookies()).delete(GUEST_COOKIE)
  refresh()
}
