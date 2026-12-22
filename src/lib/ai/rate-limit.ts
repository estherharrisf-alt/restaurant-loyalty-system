import { sql } from 'drizzle-orm'
import { db } from '@/lib/db/client'

export const AI_LIMIT_PER_HOUR = 20

/**
 * Counts one AI question against the visitor's session: 20 per hour, stored in Postgres
 * so the limit holds across serverless instances. Uses real time, not the demo clock.
 */
export async function takeAiQuota(
  sessionId: string,
): Promise<{ ok: boolean; retryAfterSec: number }> {
  const result = await db.execute<{ ai_count: number; ai_window_start: Date | string }>(sql`
    update demo_session set
      ai_window_start = case
        when ai_window_start is null or ai_window_start < now() - interval '1 hour' then now()
        else ai_window_start end,
      ai_count = case
        when ai_window_start is null or ai_window_start < now() - interval '1 hour' then 1
        else ai_count + 1 end
    where id = ${sessionId}
    returning ai_count, ai_window_start`)
  const row = result.rows[0]
  if (!row) return { ok: false, retryAfterSec: 60 }
  const windowEnd = new Date(row.ai_window_start).getTime() + 3_600_000
  return {
    ok: row.ai_count <= AI_LIMIT_PER_HOUR,
    retryAfterSec: Math.max(1, Math.ceil((windowEnd - Date.now()) / 1000)),
  }
}
