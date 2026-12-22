import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { CustomerHeader, CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { Countdown } from '@/components/customer/countdown'
import { LinkButton } from '@/components/ui/button'
import { SparkleIcon } from '@/components/ui/icons'
import { getGuestContext } from '@/lib/demo/guest'
import { formatShortDate, isExpired } from '@/lib/demo/clock'

export const metadata: Metadata = { title: 'Your reward' }

export default function RewardPage() {
  return (
    <CustomerScreen>
      <Suspense fallback={<ScreenSkeleton />}>
        <Reward />
      </Suspense>
    </CustomerScreen>
  )
}

async function Reward() {
  const ctx = await getGuestContext()
  if (!ctx) redirect('/t/4')
  const { state, now, offerSettings } = ctx
  const { guest, welcome, texts, offers } = state
  // Birthday and referral rewards that are still usable.
  const extras = offers.filter(
    (o) => o.type !== 'welcome' && !o.redeemedAt && !isExpired(o.expiresAt, now),
  )
  const redeemed = welcome.redeemedAt !== null
  const expired = !redeemed && isExpired(welcome.expiresAt, now)
  const status = redeemed ? 'Redeemed' : expired ? 'Expired' : null

  return (
    <>
      <CustomerHeader table={guest.tableNumber} />
      <h1 className="font-display mt-1 text-[26px] leading-[1.2] font-bold">
        {redeemed
          ? `Enjoy your visit, ${guest.firstName}.`
          : `Welcome, ${guest.firstName}. Your reward is ready.`}
      </h1>

      <section
        aria-label="Welcome offer"
        className={`bg-surface overflow-hidden rounded-[20px] border ${status ? 'border-line' : 'border-accent'}`}
      >
        <div className="flex flex-col items-center gap-1.5 px-5 pt-6 pb-5 text-center">
          <p className="text-muted text-[11px] font-semibold tracking-[0.12em]">WELCOME OFFER</p>
          <p className="font-display text-[30px] leading-tight font-bold">{welcome.title}</p>
          <p className="text-muted text-[13px]">{offerSettings.description}</p>
        </div>
        <div className="border-line-strong mx-4 border-t border-dashed" />
        <div className="flex flex-col items-center gap-1.5 p-5">
          <p className="text-muted text-[11px] font-semibold tracking-[0.12em]">YOUR UNIQUE CODE</p>
          <p
            className={`font-display text-[40px] leading-tight font-bold tracking-[0.06em] ${status ? 'text-muted line-through decoration-2' : 'text-accent-text'}`}
          >
            {welcome.code}
          </p>
          <p className="text-muted text-[13px]">
            {status === 'Redeemed'
              ? 'Redeemed. Thanks for coming back!'
              : status === 'Expired'
                ? 'This code has expired.'
                : 'Show this to your waiter'}
          </p>
        </div>
      </section>

      {!status && (
        <Countdown createdAt={welcome.createdAt} expiresAt={welcome.expiresAt} now={now} />
      )}

      {extras.length > 0 && (
        <section aria-label="More rewards" className="flex flex-col gap-2">
          {extras.map((o) => (
            <div
              key={o.id}
              className="border-line flex items-center gap-3 rounded-[14px] border px-4 py-3"
            >
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold">{o.title}</span>
                <span className="text-muted text-xs">
                  {o.type === 'birthday' ? 'Birthday treat' : 'For bringing a friend'} · until{' '}
                  {formatShortDate(o.expiresAt)}
                </span>
              </div>
              <span className="font-display text-accent-text text-base font-bold tracking-wide">
                {o.code}
              </span>
            </div>
          ))}
        </section>
      )}

      <nav aria-label="Next steps" className="mt-auto flex flex-col gap-2.5">
        <LinkButton href="/me/menu">
          <SparkleIcon size={18} />
          Ask the AI menu
        </LinkButton>
        <LinkButton href="/me/rate" variant="secondary">
          Finished eating? Rate your visit
        </LinkButton>
        <div className="grid grid-cols-2">
          <LinkButton href="/me/texts" variant="ghost">
            Texts ({texts.length})
          </LinkButton>
          <LinkButton href="/me/refer" variant="ghost">
            Bring a friend
          </LinkButton>
        </div>
      </nav>
    </>
  )
}
