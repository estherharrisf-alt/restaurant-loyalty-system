import { eq } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { CustomerHeader, CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { ShareLink } from '@/components/customer/share-link'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { db } from '@/lib/db/client'
import { customer } from '@/lib/db/schema'
import { getGuestContext } from '@/lib/demo/guest'
import { referralLink } from '@/lib/loyalty/texts'
import { siteUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Bring a friend' }

export default function ReferPage() {
  return (
    <CustomerScreen>
      <Suspense fallback={<ScreenSkeleton />}>
        <Refer />
      </Suspense>
    </CustomerScreen>
  )
}

async function Refer() {
  const ctx = await getGuestContext()
  if (!ctx) redirect('/t/4')
  const { guest, offers } = ctx.state
  const friends = await db
    .select({ firstName: customer.firstName })
    .from(customer)
    .where(eq(customer.referredBy, guest.id))
  const drinks = offers.filter((o) => o.type === 'referral')
  const link = referralLink(siteUrl(), guest.referralCode)

  return (
    <>
      <CustomerHeader table={guest.tableNumber} />
      <Link
        href="/me"
        className="text-muted hover:text-ink -my-2 inline-flex min-h-11 items-center gap-1 self-start text-sm"
      >
        <ChevronLeftIcon size={16} /> Your reward
      </Link>
      <section className="border-accent bg-surface flex flex-col gap-3 rounded-[20px] border px-5 py-6">
        <p className="text-accent-text text-[11px] font-semibold tracking-[0.12em]">
          BRING A FRIEND
        </p>
        <h1 className="font-display text-[26px] leading-[1.2] font-bold">
          They get a free appetizer. You get a free drink.
        </h1>
        <p className="text-muted text-sm leading-normal">
          Share your link. When a friend joins Sinkor Bistro&apos;s guest list, a free drink code
          lands on your reward card.
        </p>
        <ShareLink url={link} firstName={guest.firstName} />
      </section>

      <section
        aria-labelledby="friends-title"
        className="border-line flex flex-col gap-2 rounded-2xl border p-4"
      >
        <h2 id="friends-title" className="text-[15px] font-semibold">
          Friends who joined ({friends.length})
        </h2>
        {friends.length === 0 ? (
          <p className="text-muted text-sm">
            No one yet. In the demo, open your link in another browser or on another phone to try
            it.
          </p>
        ) : (
          <ul className="text-ink-2 text-sm">
            {friends.map((f, i) => (
              <li key={i}>{f.firstName} joined · free drink earned</li>
            ))}
          </ul>
        )}
        {drinks.length > 0 && (
          <p className="text-good text-sm font-medium">
            {drinks.length} free drink{drinks.length === 1 ? '' : 's'} waiting on your reward card.
          </p>
        )}
      </section>
    </>
  )
}
