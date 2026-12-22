import type { Metadata } from 'next'
import { Suspense } from 'react'
import { GuestsTable } from '@/components/owner/guests-table'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { Panel } from '@/components/owner/parts'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { loadOwnerData } from '@/lib/db/queries/owner'
import { getDemoContext } from '@/lib/demo/session'

export const metadata: Metadata = { title: 'Customers' }

export default function CustomersPage() {
  return (
    <>
      <Suspense fallback={<OwnerSkeleton />}>
        <Customers />
      </Suspense>
      <AutoRefresh />
    </>
  )
}

async function Customers() {
  const demo = await getDemoContext()
  const data = await loadOwnerData(demo.session.id)
  const mine = data.rows.filter((r) => r.isNew).length
  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${data.rows.length} guests on the list${mine ? `, ${mine} from your demo` : ''}. Select a name for their history.`}
        demo={demo}
      />
      <Panel title="All guests">
        <GuestsTable rows={data.rows} now={demo.now} full />
      </Panel>
    </>
  )
}
