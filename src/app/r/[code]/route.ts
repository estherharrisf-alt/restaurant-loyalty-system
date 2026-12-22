import { eq } from 'drizzle-orm'
import { NextResponse, type NextRequest } from 'next/server'
import { db } from '@/lib/db/client'
import { customer } from '@/lib/db/schema'
import { DEMO_COOKIE, DEMO_COOKIE_MAX_AGE, GUEST_COOKIE } from '@/lib/demo/cookies'
import { REFERRAL_PATTERN } from '@/lib/loyalty/codes'

/**
 * A guest's "bring a friend" link. The friend joins the referrer's demo (so the owner
 * sees both) and lands on the welcome form with an "invited by" note.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/r/[code]'>) {
  const { code } = await params
  const url = request.nextUrl.clone()
  url.search = ''
  const [referrer] = REFERRAL_PATTERN.test(code)
    ? await db
        .select({ id: customer.id, sessionId: customer.sessionId, table: customer.tableNumber })
        .from(customer)
        .where(eq(customer.referralCode, code))
    : []
  if (!referrer) {
    url.pathname = '/t/4'
    return NextResponse.redirect(url)
  }
  // The referrer opened their own link: show their share page instead.
  if (request.cookies.get(GUEST_COOKIE)?.value === referrer.id) {
    url.pathname = '/me/refer'
    return NextResponse.redirect(url)
  }

  url.pathname = `/t/${referrer.table}`
  url.searchParams.set('ref', code)
  const response = NextResponse.redirect(url)
  if (referrer.sessionId) {
    response.cookies.set(DEMO_COOKIE, referrer.sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: DEMO_COOKIE_MAX_AGE,
    })
  }
  response.cookies.delete(GUEST_COOKIE)
  return response
}
