// Cookie names and pure helpers, safe to import from proxy, server and tests.

export const DEMO_COOKIE = 'cl_demo'
export const ROLE_COOKIE = 'cl_role'
/** Which guest this browser shows on the customer phone (set when they join). */
export const GUEST_COOKIE = 'cl_guest'
export const DEMO_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

export const ROLES = ['customer', 'owner', 'waiter'] as const
export type Role = (typeof ROLES)[number]

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/** 24 URL-safe random characters (~143 bits): unguessable, so it doubles as a join token. */
export function newDemoSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

export const DEMO_SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{24}$/

const OWNER_ONLY = ['/owner', '/presenter', '/qr']

/** Which signed-in role may open a path. Customer pages are public (QR scans). */
export function roleCanAccess(pathname: string, role: string | undefined): boolean {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`)
  if (OWNER_ONLY.some(under)) return role === 'owner'
  if (under('/waiter')) return role === 'waiter' || role === 'owner'
  return true
}

/** Where each role lands after signing in. */
export const ROLE_HOME: Record<Role, string> = {
  customer: '/t/4?demo=mary',
  owner: '/owner',
  waiter: '/waiter',
}
