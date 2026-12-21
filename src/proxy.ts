import { NextResponse, type NextRequest } from 'next/server'
import {
  DEMO_COOKIE,
  DEMO_COOKIE_MAX_AGE,
  newDemoSessionId,
  ROLE_COOKIE,
  roleCanAccess,
} from '@/lib/demo/cookies'

/**
 * 1. Gives every browser a demo session id (visitors never see each other's data).
 * 2. Optimistic role check for owner and waiter pages. Sign-in is a demo convenience:
 *    anyone can pick a role on the start page.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (!roleCanAccess(pathname, request.cookies.get(ROLE_COOKIE)?.value)) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    url.search = `?next=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(url)
  }

  if (request.cookies.has(DEMO_COOKIE)) return NextResponse.next()

  const id = newDemoSessionId()
  request.cookies.set(DEMO_COOKIE, id) // visible to this same request's render
  const response = NextResponse.next({ request: { headers: request.headers } })
  response.cookies.set(DEMO_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DEMO_COOKIE_MAX_AGE,
  })
  return response
}

export const config = {
  // Pages and API routes; skip static assets and the cron route.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/cron|.*\\.(?:png|svg|ico|webp)$).*)'],
}
