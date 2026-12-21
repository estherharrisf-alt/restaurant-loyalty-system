import type { MessageTemplateKey } from '@/lib/db/schema'
import { addDays, birthdayTextDue } from '@/lib/demo/clock'

export type PlannedText = { template: MessageTemplateKey; dueAt: Date }

/** Days after joining that the offer follow-ups go out (offer is valid 14 days). */
export const REMINDER_DAY = 10
export const LAST_CHANCE_DAY = 12
export const REFERRAL_DAY = 5

/** Texts that stop once the welcome offer is redeemed. */
export const CANCEL_ON_REDEEM: readonly MessageTemplateKey[] = ['reminder', 'last_chance']

type PlanInput = {
  joinedAt: Date
  birthdayMonth: number
  welcomeExpiresAt: Date
  includeReferral?: boolean
}

/**
 * Every text a new guest will get, in due order. The welcome text is due at once;
 * follow-ups that would land after the offer has expired are skipped.
 */
export function planTexts({
  joinedAt,
  birthdayMonth,
  welcomeExpiresAt,
  includeReferral = false,
}: PlanInput): PlannedText[] {
  const plan: PlannedText[] = [{ template: 'welcome', dueAt: joinedAt }]
  for (const [template, day] of [
    ['reminder', REMINDER_DAY],
    ['last_chance', LAST_CHANCE_DAY],
  ] as const) {
    const dueAt = addDays(joinedAt, day)
    if (dueAt < welcomeExpiresAt) plan.push({ template, dueAt })
  }
  if (includeReferral) plan.push({ template: 'referral', dueAt: addDays(joinedAt, REFERRAL_DAY) })
  plan.push({ template: 'birthday', dueAt: birthdayTextDue(joinedAt, birthdayMonth) })
  return plan.sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
}

export type TextState = 'sent' | 'scheduled' | 'cancelled'

export function textState(t: { sentAt: Date | null; cancelledAt: Date | null }): TextState {
  if (t.sentAt) return 'sent'
  if (t.cancelledAt) return 'cancelled'
  return 'scheduled'
}

/** Whether a scheduled text should fire at `now`. */
export function isDue(
  t: { dueAt: Date; sentAt: Date | null; cancelledAt: Date | null },
  now: Date,
): boolean {
  return !t.sentAt && !t.cancelledAt && t.dueAt.getTime() <= now.getTime()
}
