'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { isRole, ROLE_COOKIE, ROLE_HOME, roleCanAccess, type Role } from '@/lib/demo/cookies'

const nextSchema = z
  .string()
  .regex(/^\/(?!\/)[\w\-/?=&%.]*$/) // same-site relative paths only
  .max(200)

const RANK: Record<Role, number> = { customer: 0, waiter: 1, owner: 2 }

export async function signIn(formData: FormData) {
  const role = formData.get('role')
  if (!isRole(role)) throw new Error('Unknown role')

  // Never downgrade: an owner who taps "Mary returns" (waiter) or "Customer" keeps owner
  // access, so the dashboard open in the same browser (or presenter view) stays live.
  const store = await cookies()
  const current = store.get(ROLE_COOKIE)?.value
  const effective = isRole(current) && RANK[current] > RANK[role] ? current : role
  store.set(ROLE_COOKIE, effective, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })

  const next = nextSchema.safeParse(formData.get('next'))
  const target =
    next.success && roleCanAccess(next.data.split('?')[0], effective) && next.data !== '/'
      ? next.data
      : ROLE_HOME[role]
  redirect(target)
}

export async function signOut() {
  ;(await cookies()).delete(ROLE_COOKIE)
  redirect('/')
}
