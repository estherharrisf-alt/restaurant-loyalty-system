import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { RatingPanel } from '@/components/customer/rating-panel'
import { CustomerHeader, CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { GiftBoxIcon } from '@/components/ui/icons'
import { daysLeft, isExpired } from '@/lib/demo/clock'
import { getGuestContext } from '@/lib/demo/guest'

export const metadata: Metadata = { title: 'Rate your visit' }

export default function RatePage() {
  return (
    <CustomerScreen>
      <Suspense fallback={<ScreenSkeleton />}>
        <Rate />
      </Suspense>
    </CustomerScreen>
  )
}

async function Rate() {
  const ctx = await getGuestContext()
  if (!ctx) redirect('/t/4')
  const { guest, welcome, latestRating } = ctx.state
  const active = !welcome.redeemedAt && !isExpired(welcome.expiresAt, ctx.now)
  const left = daysLeft(welcome.expiresAt, ctx.now)

  return (
    <>
      <CustomerHeader table={guest.tableNumber} />
      <RatingPanel
        firstName={guest.firstName}
        initialStars={latestRating?.stars ?? 0}
        initialFeedbackSent={Boolean(latestRating?.feedback)}
      />
      {active && (
        <aside className="border-line-strong mt-auto flex items-center gap-3 rounded-[14px] border border-dashed px-4 py-3.5">
          <GiftBoxIcon size={22} className="text-accent-text flex-none" />
          <p className="text-ink-2 text-[13px] leading-[1.45]">
            Your free appetizer code <b className="text-ink">{welcome.code}</b>{' '}
            {left > 0
              ? `is still good for ${left} day${left === 1 ? '' : 's'}.`
              : 'is good until the end of today.'}
          </p>
        </aside>
      )}
    </>
  )
}
