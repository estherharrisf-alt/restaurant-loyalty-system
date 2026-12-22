import { calendarDaysBetween, daysLeft, formatShortDate } from '@/lib/demo/clock'

/** "14 days left to use it" with one dash per day the offer is valid. */
export function Countdown({
  createdAt,
  expiresAt,
  now,
}: {
  createdAt: Date
  expiresAt: Date
  now: Date
}) {
  const left = daysLeft(expiresAt, now)
  const total = Math.max(calendarDaysBetween(createdAt, expiresAt), left, 1)
  return (
    <section className="border-line flex flex-col gap-3 rounded-2xl border p-4">
      <p className="flex items-baseline gap-2.5">
        {left > 0 ? (
          <>
            <span className="font-display text-4xl leading-none font-bold">{left}</span>
            <span className="text-ink-2 text-sm">day{left === 1 ? '' : 's'} left to use it</span>
          </>
        ) : (
          <span className="font-display text-2xl leading-none font-bold">Last day to use it</span>
        )}
        <span className="text-muted ml-auto text-xs">Expires {formatShortDate(expiresAt)}</span>
      </p>
      {/* Decorative: the number and the date carry the information. */}
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-[3px] ${i < left ? 'bg-accent' : 'bg-line'}`}
          />
        ))}
      </div>
    </section>
  )
}
