import type { Metadata } from 'next'
import { Suspense } from 'react'
import { signOut } from '@/actions/auth'
import { CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { RedeemPanel } from '@/components/waiter/redeem-panel'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { getDemoContext } from '@/lib/demo/session'
import { lookupCode } from '@/lib/loyalty/redeem'

export const metadata: Metadata = { title: 'Redeem a code' }

export default function WaiterPage({ searchParams }: PageProps<'/waiter'>) {
  return (
    <CustomerScreen>
      <header className="flex min-h-[46px] items-center gap-2">
        <div className="mr-auto flex flex-col">
          <h1 className="font-display text-xl font-bold">Redeem a code</h1>
          <p className="text-muted text-xs">Signed in as Waiter · Sinkor Bistro</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="text-muted hover:text-ink min-h-11 px-1 text-[13px]">
            Sign out
          </button>
        </form>
        <ThemeToggle />
      </header>
      <Suspense fallback={<ScreenSkeleton blocks={2} />}>
        <Redeem searchParams={searchParams} />
      </Suspense>
    </CustomerScreen>
  )
}

async function Redeem({ searchParams }: Pick<PageProps<'/waiter'>, 'searchParams'>) {
  const raw = (await searchParams).code
  const code = typeof raw === 'string' ? raw.slice(0, 20) : ''
  // Opened from "Mary returns": check the code straight away.
  let initial = null
  if (code) {
    const { session, now } = await getDemoContext()
    initial = await lookupCode(code, session.id, now)
  }
  return <RedeemPanel initialCode={code} initialResult={initial} />
}
