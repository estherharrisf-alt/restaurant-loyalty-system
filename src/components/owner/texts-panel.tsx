import Link from 'next/link'
import type { Message } from '@/lib/db/schema'
import { daysLeft, formatShortDate } from '@/lib/demo/clock'
import { textState } from '@/lib/loyalty/scheduler'
import { TEMPLATE_INFO } from '@/lib/loyalty/templates'
import { EmptyState, Panel, TextBadge } from './parts'

function when(text: Message, expiresAt: Date | undefined) {
  const date = formatShortDate(text.sentAt ?? text.dueAt)
  if ((text.template === 'reminder' || text.template === 'last_chance') && expiresAt) {
    const left = daysLeft(expiresAt, text.dueAt)
    return `${date} · ${left} day${left === 1 ? '' : 's'} left`
  }
  return `${date} · ${TEMPLATE_INFO[text.template].when}`
}

/** "Texts for Mary": every planned text with its Sent / Scheduled / Cancelled state. */
export function TextsPanel({
  name,
  texts,
  expiresAt,
  phoneHref,
}: {
  name?: string
  texts: Message[]
  expiresAt?: Date
  /** Link to the guest's phone view; only for guests in this browser's demo. */
  phoneHref?: string
}) {
  return (
    <Panel title={name ? `Texts for ${name}` : 'Texts'}>
      {!name ? (
        <EmptyState href="/t/4?demo=mary" cta="Join as Mary at table 4">
          No guest has joined in your demo yet. When Mary joins, her scheduled texts appear here.
        </EmptyState>
      ) : (
        <>
          <ul>
            {texts.map((text) => (
              <li
                key={text.id}
                className="border-bubble flex items-center gap-3 border-b px-[18px] py-3.5"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{TEMPLATE_INFO[text.template].label}</span>
                  <span className="text-muted text-xs">{when(text, expiresAt)}</span>
                </div>
                <TextBadge state={textState(text)} />
              </li>
            ))}
          </ul>
          {phoneHref && (
            <Link
              href={phoneHref}
              className="text-muted hover:text-ink flex min-h-11 items-center px-[18px] py-3 text-[13px]"
            >
              See {name}&apos;s phone
            </Link>
          )}
        </>
      )}
    </Panel>
  )
}
