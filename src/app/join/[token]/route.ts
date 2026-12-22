import { NextResponse, type NextRequest } from 'next/server'
import {
  DEMO_COOKIE,
  DEMO_COOKIE_MAX_AGE,
  DEMO_SESSION_ID_PATTERN,
  GUEST_COOKIE,
} from '@/lib/demo/cookies'

/**
 * "Try it on your own phone": the presenter's QR code points here. The phone joins the
 * presenter's demo session, so its guest appears live on the presenter's dashboard.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/join/[token]'>) {
  const { token } = await params
  const url = request.nextUrl.clone()
  url.search = ''
  if (!DEMO_SESSION_ID_PATTERN.test(token)) {
    url.pathname = '/'
    return NextResponse.redirect(url)
  }
  url.pathname = '/t/4'
  const response = NextResponse.redirect(url)
  const secure = process.env.NODE_ENV === 'production'
  response.cookies.set(DEMO_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: DEMO_COOKIE_MAX_AGE,
  })
  // This phone becomes a new guest in that demo.
  response.cookies.delete(GUEST_COOKIE)
  return response
}
