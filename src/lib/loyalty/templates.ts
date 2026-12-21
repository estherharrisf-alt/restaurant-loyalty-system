import type { MessageTemplateKey, MessageTemplates, OfferSettings } from '@/lib/db/schema'

export const DEFAULT_OFFER: OfferSettings = {
  title: 'Free appetizer',
  description: 'Any starter on the menu, one per guest',
  validityDays: 14,
}

export const DEFAULT_TEMPLATES: MessageTemplates = {
  welcome:
    'Welcome to {restaurant}, {firstName}! Your free appetizer code is {code}. Show it to your waiter within {daysLeft} days.',
  reminder:
    'Hi {firstName}, your free appetizer at {restaurant} expires in {daysLeft} days. Show code {code} on your next visit.',
  last_chance: '{firstName}, we still owe you that free appetizer! Friday is jollof night.',
  birthday:
    'Happy birthday month, {firstName}! Dessert is on us any day in {birthdayMonth}. Code {birthdayCode}.',
  referral: 'Bring a friend: they get a free appetizer and you get a free drink. {referralLink}',
}

/** How each text is labelled on the dashboard and when it goes out. */
export const TEMPLATE_INFO: Record<MessageTemplateKey, { label: string; when: string }> = {
  welcome: { label: 'Welcome offer', when: 'on joining' },
  reminder: { label: 'Offer reminder', when: 'day 10 · 4 days left' },
  last_chance: { label: 'Last-chance nudge', when: 'day 12 · 2 days left' },
  birthday: { label: 'Birthday treat', when: 'birthday month' },
  referral: { label: 'Bring a friend', when: 'day 5' },
}

export const TEMPLATE_VARIABLES = [
  'firstName',
  'restaurant',
  'code',
  'daysLeft',
  'birthdayMonth',
  'birthdayCode',
  'referralLink',
] as const

export type TemplateVars = Partial<Record<(typeof TEMPLATE_VARIABLES)[number], string | number>>

/** Replaces {name} placeholders. Unknown or missing placeholders are removed. */
export function renderTemplate(template: string, vars: TemplateVars): string {
  return template
    .replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = vars[key as keyof TemplateVars]
      return value === undefined ? '' : String(value)
    })
    .replace(/\s{2,}/g, ' ')
    .trim()
}
