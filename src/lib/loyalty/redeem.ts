import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db/client'
import { customer, message, offer, rating } from '@/lib/db/schema'
import { isExpired } from '@/lib/demo/clock'
import { CODE_PATTERN, normalizeCode } from './codes'
import { CANCEL_ON_REDEEM } from './scheduler'

export type CodeStatus = 'valid' | 'redeemed' | 'expired' | 'not_found' | 'sample' | 'invalid'

/** What the waiter sees after checking a code. Dates are ISO strings (sent to the client). */
export type CodeLookup = {
  status: CodeStatus
  code: string
  title?: string
  firstName?: string
  expiresAt?: string
  redeemedAt?: string
  visits?: number
  lastRating?: number | null
}

/**
 * Finds a code the waiter typed. Codes from the visitor's own demo can be redeemed;
 * sample guests' codes are shown read-only; other visitors' codes don't exist here.
 */
export async function lookupCode(input: string, sessionId: string, now: Date): Promise<CodeLookup> {
  const code = normalizeCode(input)
  if (!CODE_PATTERN.test(code)) return { status: 'invalid', code }

  const [row] = await db
    .select({ offer, guest: customer })
    .from(offer)
    .innerJoin(customer, eq(offer.customerId, customer.id))
    .where(eq(offer.code, code))
  if (!row || (row.offer.sessionId !== null && row.offer.sessionId !== sessionId)) {
    return { status: 'not_found', code }
  }
  const [last] = await db
    .select({ stars: rating.stars })
    .from(rating)
    .where(eq(rating.customerId, row.guest.id))
    .orderBy(desc(rating.createdAt))
    .limit(1)

  const status: CodeStatus = row.offer.redeemedAt
    ? 'redeemed'
    : isExpired(row.offer.expiresAt, now)
      ? 'expired'
      : row.offer.sessionId === null
        ? 'sample'
        : 'valid'
  return {
    status,
    code,
    title: row.offer.title,
    firstName: row.guest.firstName,
    expiresAt: row.offer.expiresAt.toISOString(),
    redeemedAt: row.offer.redeemedAt?.toISOString(),
    visits: row.guest.visitCount,
    lastRating: last?.stars ?? null,
  }
}

/**
 * Marks a code used: one more visit for the guest, and the welcome offer's pending
 * reminder texts are cancelled. Locks the offer row so a double tap redeems once.
 */
export async function redeemCode(input: string, sessionId: string, now: Date): Promise<CodeLookup> {
  const code = normalizeCode(input)
  const done = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(offer)
      .where(and(eq(offer.code, code), eq(offer.sessionId, sessionId)))
      .for('update')
    if (!row || row.redeemedAt || isExpired(row.expiresAt, now)) return false

    await tx.update(offer).set({ redeemedAt: now }).where(eq(offer.id, row.id))
    await tx
      .update(customer)
      .set({ visitCount: sql`${customer.visitCount} + 1` })
      .where(eq(customer.id, row.customerId))
    if (row.type === 'welcome') {
      await tx
        .update(message)
        .set({ cancelledAt: now })
        .where(
          and(
            eq(message.customerId, row.customerId),
            inArray(message.template, [...CANCEL_ON_REDEEM]),
            isNull(message.sentAt),
            isNull(message.cancelledAt),
          ),
        )
    }
    return true
  })
  const after = await lookupCode(code, sessionId, now)
  // Report the real state if the redeem didn't happen (already used, expired, unknown).
  return done ? after : { ...after, status: after.status === 'valid' ? 'not_found' : after.status }
}
