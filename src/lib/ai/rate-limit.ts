import { createHash } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db/client'

export const AI_LIMIT_PER_HOUR = 20
/** Per network address, so scripts that drop cookies can't spend the AI credit. */
export const AI_LIMIT_PER_IP_PER_HOUR = 60

type Quota = { ok: boolean; retryAfterSec: number }

/**
 * Counts one AI question against the visitor's session (20 an hour) and against their
 * network address (60 an hour, stored as a salted hash, never the raw IP). Counts live in
 * Postgres so the limits hold across serverless instances. Real time, not the demo clock.
 */
export async function takeAiQuota(sessionId: string, ip: string | null): Promise<Quota> {
  const session = await take(`session:${sessionId}`, AI_LIMIT_PER_HOUR)
  if (!session.ok || !ip) return session
  return take(`ip:${hashIp(ip)}`, AI_LIMIT_PER_IP_PER_HOUR)
}

function hashIp(ip: string): string {
  const salt = process.env.CRON_SECRET ?? 'corex-loyalty'
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)
}

async function take(key: string, limit: number): Promise<Quota> {
  const result = await db.execute<{ count: number; window_start: Date | string }>(sql`
    insert into rate_limit (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      window_start = case when rate_limit.window_start < now() - interval '1 hour'
        then now() else rate_limit.window_start end,
      count = case when rate_limit.window_start < now() - interval '1 hour'
        then 1 else rate_limit.count + 1 end
    returning count, window_start`)
  const row = result.rows[0]
  const windowEnd = new Date(row.window_start).getTime() + 3_600_000
  return {
    ok: row.count <= limit,
    retryAfterSec: Math.max(1, Math.ceil((windowEnd - Date.now()) / 1000)),
  }
}

/** The caller's address as Vercel reports it (first hop of x-forwarded-for). */
export function clientIp(headers: Headers): string | null {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip')
}
