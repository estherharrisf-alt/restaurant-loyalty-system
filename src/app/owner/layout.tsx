import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OwnerNav, OwnerNavView } from '@/components/owner/owner-nav'

export const metadata: Metadata = { title: { default: 'Owner dashboard', template: '%s · Owner' } }

export default function OwnerLayout({ children }: LayoutProps<'/owner'>) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Suspense fallback={<OwnerNavView pathname="" />}>
        <OwnerNav />
      </Suspense>
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-8 sm:py-7">
        {children}
      </main>
    </div>
  )
}
