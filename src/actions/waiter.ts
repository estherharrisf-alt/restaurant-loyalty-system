'use server'

import { z } from 'zod'
import { getDemoContext } from '@/lib/demo/session'
import { lookupCode, redeemCode, type CodeLookup } from '@/lib/loyalty/redeem'

const codeSchema = z.string().trim().min(1).max(20)

export async function checkCodeAction(code: string): Promise<CodeLookup> {
  const parsed = codeSchema.safeParse(code)
  if (!parsed.success) return { status: 'invalid', code: '' }
  const { session, now } = await getDemoContext()
  return lookupCode(parsed.data, session.id, now)
}

export async function redeemCodeAction(code: string): Promise<CodeLookup> {
  const parsed = codeSchema.safeParse(code)
  if (!parsed.success) return { status: 'invalid', code: '' }
  const { session, now } = await getDemoContext()
  return redeemCode(parsed.data, session.id, now)
}
