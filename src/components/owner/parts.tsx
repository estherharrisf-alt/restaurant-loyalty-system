import Link from 'next/link'
import type { ReactNode } from 'react'
import type { TextState } from '@/lib/loyalty/scheduler'

export function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`border-line min-w-0 overflow-hidden rounded-2xl border ${className}`}>
      <div className="border-line flex items-center justify-between gap-3 border-b px-[18px] py-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** A KPI tile: label, big number, one line of context. Not a chart. */
export function StatTile({
  label,
  value,
  note,
  accentNote = false,
}: {
  label: string
  value: string
  note: string
  accentNote?: boolean
}) {
  return (
    <div className="border-line flex flex-col gap-1.5 rounded-2xl border p-[18px]">
      <span className="text-muted text-[13px]">{label}</span>
      <span className="font-display text-[32px] leading-tight font-bold">{value}</span>
      <span className={`text-xs ${accentNote ? 'text-accent-text' : 'text-muted'}`}>{note}</span>
    </div>
  )
}

const BADGE: Record<TextState, string> = {
  sent: 'text-accent-text border-accent-text',
  scheduled: 'text-muted border-muted',
  cancelled: 'text-muted border-line-strong line-through',
}
const BADGE_LABEL: Record<TextState, string> = {
  sent: 'Sent',
  scheduled: 'Scheduled',
  cancelled: 'Cancelled',
}

/** Text status pill; the word carries the meaning, colour only supports it. */
export function TextBadge({ state }: { state: TextState }) {
  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${BADGE[state]}`}>
      {BADGE_LABEL[state]}
    </span>
  )
}

export function NewBadge() {
  return (
    <span className="bg-accent text-on-accent ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold">
      NEW
    </span>
  )
}

export function EmptyState({
  children,
  href,
  cta,
}: {
  children: ReactNode
  href?: string
  cta?: string
}) {
  return (
    <div className="text-muted flex flex-col items-start gap-3 px-[18px] py-6 text-sm">
      <p>{children}</p>
      {href && cta && (
        <Link
          href={href}
          className="text-accent-text font-medium underline-offset-2 hover:underline"
        >
          {cta}
        </Link>
      )}
    </div>
  )
}

/** Shared table styling from the dashboard mock-up. */
export const th = 'text-muted px-3.5 py-3 text-left text-xs font-medium whitespace-nowrap'
export const td = 'border-bubble border-t px-3.5 py-3 whitespace-nowrap'
