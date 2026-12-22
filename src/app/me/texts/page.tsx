import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { signIn } from '@/actions/auth'
import { CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { FastForwardButton } from '@/components/customer/fast-forward-button'
import { TextThread } from '@/components/customer/text-thread'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { Button, LinkButton } from '@/components/ui/button'
import { ClockIcon } from '@/components/ui/icons'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { countScheduledTexts } from '@/lib/db/queries/guest'
import { formatOffset, formatShortDate, isExpired } from '@/lib/demo/clock'
import { getGuestContext } from '@/lib/demo/guest'

export const metadata: Metadata = { title: 'Texts' }

export default function TextsPage() {
  return (
    <CustomerScreen className="gap-3.5 px-4 pt-4 pb-5">
      <Suspense fallback={<ScreenSkeleton />}>
        <Texts />
      </Suspense>
      <AutoRefresh />
    </CustomerScreen>
  )
}

async function Texts() {
  const ctx = await getGuestContext()
  if (!ctx) redirect('/t/4')
  const { state, now, session } = ctx
  const { guest, welcome, texts } = state
  const scheduled = await countScheduledTexts(guest.id)
  const offset = formatOffset(session.clockOffsetMinutes)
  const canRedeem = !welcome.redeemedAt && !isExpired(welcome.expiresAt, now)

  return (
    <>
      <p className="bg-chip text-ink-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs">
        <ClockIcon size={16} className="text-accent-text flex-none" />
        <span>
          Simulated texts. Demo clock: <b className="text-ink">{formatShortDate(now)}</b>{' '}
          {offset ? `(${offset})` : '(today)'}
        </span>
      </p>

      <header className="border-line flex items-center gap-3 border-b px-1 pb-3">
        <span
          className="bg-accent text-on-accent flex size-10 items-center justify-center rounded-full text-base font-bold"
          aria-hidden="true"
        >
          SB
        </span>
        <div className="mr-auto flex flex-col">
          <h1 className="text-[15px] font-semibold">Sinkor Bistro</h1>
          <p className="text-muted text-xs">Text message to {guest.firstName}</p>
        </div>
        <ThemeToggle />
      </header>

      <TextThread texts={texts} joinedAt={guest.joinedAt} welcomeExpiresAt={welcome.expiresAt} />

      {scheduled > 0 && (
        <aside className="border-line-strong flex flex-col gap-3 rounded-[14px] border border-dashed p-4">
          <p className="text-ink-2 text-[13px] leading-[1.45]">
            {scheduled} more text{scheduled === 1 ? ' is' : 's are'} scheduled. Move the demo clock
            forward to watch {scheduled === 1 ? 'it' : 'them'} arrive.
          </p>
          <FastForwardButton days={14} />
        </aside>
      )}

      <div className="mt-auto flex flex-col gap-2.5">
        {canRedeem ? (
          <form action={signIn}>
            <input type="hidden" name="role" value="waiter" />
            <input type="hidden" name="next" value={`/waiter?code=${welcome.code}`} />
            <Button type="submit" className="w-full">
              {guest.firstName} returns: redeem the code
            </Button>
          </form>
        ) : (
          <LinkButton href="/me">Back to the reward card</LinkButton>
        )}
        <LinkButton href="/" variant="ghost">
          Back to start
        </LinkButton>
      </div>
    </>
  )
}
