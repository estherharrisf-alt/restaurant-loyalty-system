import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SettingsForm } from '@/components/owner/settings-form'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { effectiveOffer, effectiveTemplates, getRestaurant } from '@/lib/db/queries/restaurant'
import { getDemoContext } from '@/lib/demo/session'

export const metadata: Metadata = { title: 'Offers and texts' }

export default function OffersPage() {
  return (
    <Suspense fallback={<OwnerSkeleton />}>
      <Offers />
    </Suspense>
  )
}

async function Offers() {
  const [demo, restaurant] = await Promise.all([getDemoContext(), getRestaurant()])
  const edited = Object.keys(demo.session.settings).length > 0
  return (
    <>
      <PageHeader
        title="Offers and texts"
        subtitle="Changes apply to your demo only. New guests get the new offer; texts use the wording at the moment they are sent."
        demo={demo}
      />
      <SettingsForm
        offer={effectiveOffer(restaurant, demo.session)}
        templates={effectiveTemplates(restaurant, demo.session)}
        edited={edited}
      />
    </>
  )
}
