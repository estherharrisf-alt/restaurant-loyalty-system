import { eq, sql } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db } from '@/lib/db/client'
import { demoSession, type DemoSession } from '@/lib/db/schema'
import { demoNow } from './clock'
import { DEMO_COOKIE, DEMO_SESSION_ID_PATTERN } from './cookies'

export type DemoContext = { session: DemoSession; now: Date }

/** The visitor's demo session id from the cookie the proxy sets on every request. */
export async function demoSessionId(): Promise<string> {
  const id = (await cookies()).get(DEMO_COOKIE)?.value
  if (!id || !DEMO_SESSION_ID_PATTERN.test(id)) {
    throw new Error('Missing demo session cookie')
  }
  return id
}

/**
 * Loads (or creates) the visitor's demo session and the demo clock's "now".
 * The nightly reset deletes every session, so a missing row is simply recreated.
 */
export async function getDemoContext(): Promise<DemoContext> {
  const id = await demoSessionId()
  const [session] = await db
    .insert(demoSession)
    .values({ id })
    .onConflictDoUpdate({ target: demoSession.id, set: { lastSeenAt: sql`now()` } })
    .returning()
  return { session, now: demoNow(new Date(), session.clockOffsetMinutes) }
}

export async function setClockOffset(sessionId: string, offsetMinutes: number) {
  await db
    .update(demoSession)
    .set({ clockOffsetMinutes: offsetMinutes })
    .where(eq(demoSession.id, sessionId))
}
