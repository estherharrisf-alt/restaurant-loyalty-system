import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { MenuChat } from '@/components/customer/menu-chat'
import { CustomerScreen, ScreenSkeleton } from '@/components/customer/screen'
import { cardSubtitle } from '@/lib/ai/scripted'
import { formatPrice } from '@/lib/ai/types'
import { getMenu } from '@/lib/db/queries/restaurant'
import { isExpired } from '@/lib/demo/clock'
import { getGuestContext } from '@/lib/demo/guest'

export const metadata: Metadata = { title: 'AI menu' }

export default function MenuPage() {
  return (
    <CustomerScreen className="gap-3.5 px-4 pt-5 pb-0">
      <Suspense fallback={<ScreenSkeleton />}>
        <Menu />
      </Suspense>
    </CustomerScreen>
  )
}

async function Menu() {
  const [ctx, menu] = await Promise.all([getGuestContext(), getMenu()])
  if (!ctx) redirect('/t/4')
  const { welcome, guest } = ctx.state
  const freeStarter = !welcome.redeemedAt && !isExpired(welcome.expiresAt, ctx.now)

  return (
    <MenuChat
      firstName={guest.firstName}
      freeStarter={freeStarter}
      cards={Object.fromEntries(
        menu.map((m) => [
          m.id,
          {
            name: m.name,
            subtitle: cardSubtitle(m),
            price: formatPrice(m.priceCents),
            isStarter: m.category === 'starter',
          },
        ]),
      )}
    />
  )
}
