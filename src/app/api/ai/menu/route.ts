import { answerMenuQuestion } from '@/lib/ai/engine'
import { clientIp, takeAiQuota } from '@/lib/ai/rate-limit'
import type { GuestInfo } from '@/lib/ai/types'
import { getMenu } from '@/lib/db/queries/restaurant'
import { isExpired } from '@/lib/demo/clock'
import { getGuestContext } from '@/lib/demo/guest'
import { getDemoContext } from '@/lib/demo/session'
import { askSchema } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = askSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid question.' },
      { status: 400 },
    )
  }

  const { session } = await getDemoContext()
  const quota = await takeAiQuota(session.id, clientIp(request.headers))
  if (!quota.ok) {
    return Response.json(
      { error: "You've asked a lot of questions. Please try again in a little while." },
      { status: 429, headers: { 'Retry-After': String(quota.retryAfterSec) } },
    )
  }

  const [menu, guestCtx] = await Promise.all([getMenu(), getGuestContext()])
  const welcome = guestCtx?.state.welcome
  const guest: GuestInfo = {
    firstName: guestCtx?.state.guest.firstName,
    freeStarter: Boolean(
      welcome && !welcome.redeemedAt && !isExpired(welcome.expiresAt, guestCtx.now),
    ),
    freeStarterUsed: Boolean(welcome?.redeemedAt),
    code: welcome?.code,
  }

  const answer = await answerMenuQuestion({
    question: parsed.data.question,
    history: parsed.data.history,
    menu,
    guest,
  })
  return Response.json(answer)
}
