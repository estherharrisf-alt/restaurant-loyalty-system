import type { MessageTemplateKey, MessageTemplates } from '@/lib/db/schema'
import { daysLeft, formatMonth } from '@/lib/demo/clock'
import { renderTemplate } from './templates'

export type TextContext = {
  templates: MessageTemplates
  restaurantName: string
  firstName: string
  birthdayMonth: number
  referralLink: string
  welcomeCode: string
  welcomeExpiresAt: Date
  birthdayCode?: string
}

/** The body of a text as it reads when it is sent at `sentAt`. */
export function renderText(template: MessageTemplateKey, ctx: TextContext, sentAt: Date): string {
  return renderTemplate(ctx.templates[template], {
    firstName: ctx.firstName,
    restaurant: ctx.restaurantName,
    code: ctx.welcomeCode,
    daysLeft: daysLeft(ctx.welcomeExpiresAt, sentAt),
    birthdayMonth: formatMonth(ctx.birthdayMonth),
    birthdayCode: ctx.birthdayCode,
    referralLink: ctx.referralLink,
  })
}

export function referralLink(siteUrl: string, referralCode: string): string {
  return `${siteUrl.replace(/\/$/, '')}/r/${referralCode}`
}
