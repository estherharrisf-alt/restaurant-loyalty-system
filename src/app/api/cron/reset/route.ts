import { timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/db/client'
import { runSeed } from '@/lib/seed'
import { siteUrl } from '@/lib/site'

/** True when the Authorization header carries the configured CRON_SECRET. */
function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret || !header) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(header)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

/**
 * Nightly reset, called by Vercel Cron (vercel.json) with `Authorization: Bearer <CRON_SECRET>`.
 * Wipes every visitor's demo and reloads Sinkor Bistro's sample data.
 */
export async function GET(request: Request) {
  if (!authorized(request.headers.get('authorization'))) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }
  const result = await runSeed(db, { siteUrl: siteUrl() })
  console.info(`[cron] demo reset: ${result.guests} guests, ${result.menuItems} menu items`)
  return Response.json({ ok: true, ...result })
}
