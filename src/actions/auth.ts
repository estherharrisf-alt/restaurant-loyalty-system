'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { isRole, ROLE_COOKIE, ROLE_HOME, roleCanAccess } from '@/lib/demo/cookies'

const nextSchema = z
  .string()
  .regex(/^\/(?!\/)[\w\-/?=&%.]*$/) // same-site relative paths only
  .max(200)

export async function signIn(formData: FormData) {
  const role = formData.get('role')
  if (!isRole(role)) throw new Error('Unknown role')

  const store = await cookies()
  store.set(ROLE_COOKIE, role, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })

  const next = nextSchema.safeParse(formData.get('next'))
  const target =
    next.success && roleCanAccess(next.data.split('?')[0], role) && next.data !== '/'
      ? next.data
      : ROLE_HOME[role]
  redirect(target)
}

export async function signOut() {
  ;(await cookies()).delete(ROLE_COOKIE)
  redirect('/')
}
