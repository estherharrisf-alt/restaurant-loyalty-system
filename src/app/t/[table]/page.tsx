import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { CustomerHeader, CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { JoinForm } from '@/components/customer/join-form'
import { GiftIcon } from '@/components/ui/icons'
import { referrerName } from '@/lib/db/queries/guest'
import { getGuestContext } from '@/lib/demo/guest'
import { tableSchema } from '@/lib/validation'

export const metadata: Metadata = { title: 'Welcome to Sinkor Bistro' }

// Prefilled details when the visitor taps "Customer" on the start page (?demo=mary).
const MARY = { firstName: 'Mary', phone: '+231 77 000 1234', birthdayMonth: '1' }

export default function TablePage({ params, searchParams }: PageProps<'/t/[table]'>) {
  return (
    <CustomerScreen>
      <Suspense fallback={<ScreenSkeleton />}>
        <Welcome params={params} searchParams={searchParams} />
      </Suspense>
    </CustomerScreen>
  )
}

async function Welcome({ params, searchParams }: PageProps<'/t/[table]'>) {
  const table = tableSchema.safeParse((await params).table)
  if (!table.success) notFound()
  // Already joined in this browser: go straight to the reward card.
  if (await getGuestContext()) redirect('/me')
  const query = await searchParams
  const prefill = query.demo === 'mary' ? MARY : undefined
  const ref = typeof query.ref === 'string' ? query.ref : undefined
  const invitedBy = ref ? await referrerName(ref) : null

  return (
    <>
      <CustomerHeader table={table.data} />
      <section
        aria-labelledby="gift-title"
        className="border-accent bg-surface flex flex-col items-center gap-3 rounded-[20px] border px-5 py-7 text-center"
      >
        <span className="bg-chip text-accent-text flex size-[72px] items-center justify-center rounded-full">
          <GiftIcon size={36} strokeWidth={1.6} />
        </span>
        <p className="text-accent-text text-[11px] font-semibold tracking-[0.12em]">
          {invitedBy ? `${invitedBy.toUpperCase()} INVITED YOU` : 'A GIFT BEFORE YOU ORDER'}
        </p>
        <h1 id="gift-title" className="font-display text-[28px] leading-[1.15] font-bold">
          Your first appetizer is on us
        </h1>
        <p className="text-muted text-sm leading-normal">
          Join Sinkor Bistro&apos;s guest list to unlock it. Use it today or on your next visit.
        </p>
      </section>
      <JoinForm table={table.data} prefill={prefill} referralCode={invitedBy ? ref : undefined} />
    </>
  )
}
