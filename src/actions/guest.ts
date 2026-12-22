'use server'

import { redirect } from 'next/navigation'
import { joinGuest, saveRating } from '@/lib/db/queries/guest'
import { getGuestContext, setGuestCookie } from '@/lib/demo/guest'
import { getDemoContext } from '@/lib/demo/session'
import {
  feedbackSchema,
  fieldErrors,
  joinSchema,
  starsSchema,
  type FieldErrors,
} from '@/lib/validation'

export type JoinState = {
  errors?: FieldErrors<'firstName' | 'phone' | 'birthdayMonth' | 'form'>
  values?: Record<string, string>
}

export async function joinAction(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const raw = Object.fromEntries(
    ['firstName', 'phone', 'birthdayMonth', 'table'].map((k) => [k, String(formData.get(k) ?? '')]),
  )
  const ref = formData.get('ref')
  const parsed = joinSchema.safeParse({
    ...raw,
    ref: typeof ref === 'string' && ref ? ref : undefined,
  })
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw }

  const { session, now } = await getDemoContext()
  const { customerId } = await joinGuest(session, now, parsed.data)
  await setGuestCookie(customerId)
  redirect('/me')
}

async function requireGuest() {
  const ctx = await getGuestContext()
  if (!ctx) redirect('/')
  return ctx
}

/** Called as soon as a star is tapped, so the owner sees the rating live. */
export async function rateAction(stars: number) {
  const value = starsSchema.parse(stars)
  const { session, now, state } = await requireGuest()
  await saveRating(state.guest.id, session.id, now, { stars: value })
}

export async function googleReviewAction() {
  const { session, now, state } = await requireGuest()
  const stars = state.latestRating?.stars
  if (!stars || stars < 4) redirect('/me/rate')
  await saveRating(state.guest.id, session.id, now, { stars, sentToGoogle: true })
  redirect('/review')
}

export type FeedbackState = { sent?: boolean; errors?: FieldErrors<'feedback' | 'stars'> }

export async function feedbackAction(
  _prev: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  const parsed = feedbackSchema.safeParse({
    stars: formData.get('stars'),
    feedback: formData.get('feedback'),
  })
  if (!parsed.success) return { errors: fieldErrors(parsed.error) }
  const { session, now, state } = await requireGuest()
  await saveRating(state.guest.id, session.id, now, {
    stars: parsed.data.stars,
    feedback: parsed.data.feedback,
    sentToGoogle: false,
  })
  return { sent: true }
}
