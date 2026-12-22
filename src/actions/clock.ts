'use server'

import { refresh } from 'next/cache'
import { z } from 'zod'
import { fireDueTexts } from '@/lib/loyalty/fire'
import { demoNow } from '@/lib/demo/clock'
import { getDemoContext, setClockOffset } from '@/lib/demo/session'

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
