import type { ReactNode } from 'react'
import { formatOffset, formatShortDate } from '@/lib/demo/clock'
import type { DemoContext } from '@/lib/demo/session'
import { ClockBar } from './clock-bar'

/** Title, one-line status and the demo clock, as on the dashboard mock-up. */
export function PageHeader({
  title,
  subtitle,
  demo,
}: {
  title: string
  subtitle?: ReactNode
  demo: DemoContext
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] leading-tight font-bold">{title}</h1>
        {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
      </div>
      <ClockBar
        dateLabel={formatShortDate(demo.now)}
        offsetLabel={formatOffset(demo.session.clockOffsetMinutes)}
      />
    </div>
  )
}

/** Loading state for owner pages. */
export function OwnerSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="bg-chip h-14 w-64 animate-pulse rounded-xl" />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-chip h-28 animate-pulse rounded-2xl" />
        ))}
      </div>
      <div className="bg-chip h-80 animate-pulse rounded-2xl" />
    </div>
  )
}
