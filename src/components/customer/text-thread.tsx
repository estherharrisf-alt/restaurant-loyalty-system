import type { Message, MessageTemplateKey } from '@/lib/db/schema'
import { calendarDaysBetween, daysLeft, formatShortDate } from '@/lib/demo/clock'

function label(template: MessageTemplateKey, sentAt: Date, joinedAt: Date, expiresAt: Date) {
  const day = calendarDaysBetween(joinedAt, sentAt)
  switch (template) {
    case 'welcome':
      return 'on joining'
    case 'last_chance': {
      const left = daysLeft(expiresAt, sentAt)
      return `${left} day${left === 1 ? '' : 's'} left on the offer`
    }
    case 'birthday':
      return 'birthday month'
    default:
      return `day ${day}`
  }
}

/** The SMS thread: one date header per day, grey bubbles from the restaurant. */
export function TextThread({
  texts,
  joinedAt,
  welcomeExpiresAt,
}: {
  texts: Message[]
  joinedAt: Date
  welcomeExpiresAt: Date
}) {
  // One header per date, plus a new one when the reason changes (day 10 vs birthday).
  const headers = texts.map((t) => {
    const sentAt = t.sentAt ?? t.dueAt
    return `${formatShortDate(sentAt)} · ${label(t.template, sentAt, joinedAt, welcomeExpiresAt)}`
  })
  return (
    <ol className="flex flex-col gap-2.5" aria-label="Text messages" aria-live="polite">
      {texts.map((text, i) => {
        const header = i === 0 || headers[i] !== headers[i - 1]
        return (
          <li key={text.id} className="flex flex-col gap-2.5">
            {header && <p className="text-muted mt-1 self-center text-[11px]">{headers[i]}</p>}
            <p className="bg-bubble max-w-[82%] rounded-[18px_18px_18px_4px] px-3.5 py-2.5 text-sm leading-[1.45] break-words">
              {text.body}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
