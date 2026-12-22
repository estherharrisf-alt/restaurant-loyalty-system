import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { NewBadge, Panel, td, th } from '@/components/owner/parts'
import { TextsPanel } from '@/components/owner/texts-panel'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { guestDetail } from '@/lib/db/queries/owner'
import { daysLeft, formatMonth, formatShortDate, isExpired } from '@/lib/demo/clock'
import { getDemoContext } from '@/lib/demo/session'

export const metadata: Metadata = { title: 'Customer' }

const UUID = /^[0-9a-f-]{36}$/

export default function CustomerPage({ params }: PageProps<'/owner/customers/[id]'>) {
  return (
    <>
      <Link
        href="/owner/customers"
        className="text-muted hover:text-ink -mb-3 inline-flex min-h-11 items-center gap-1 self-start text-sm"
      >
        <ChevronLeftIcon size={16} /> All customers
      </Link>
      <Suspense fallback={<OwnerSkeleton />}>
        <Customer params={params} />
      </Suspense>
      <AutoRefresh />
    </>
  )
}

async function Customer({ params }: Pick<PageProps<'/owner/customers/[id]'>, 'params'>) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const demo = await getDemoContext()
  const detail = await guestDetail(demo.session.id, id)
  if (!detail) notFound()
  const { guest, offers, texts, ratings, isNew, referredBy } = detail
  const welcome = offers.find((o) => o.type === 'welcome')

  const facts: [string, string][] = [
    ['Phone', guest.phone],
    ['Birthday month', formatMonth(guest.birthdayMonth)],
    ['Joined', `${formatShortDate(guest.joinedAt)} at table ${guest.tableNumber}`],
    ['Visits', String(guest.visitCount)],
    ...(referredBy ? ([['Referred by', referredBy]] as [string, string][]) : []),
  ]

  return (
    <>
      <PageHeader
        title={guest.firstName}
        subtitle={isNew ? 'Joined in your demo' : 'Sample guest'}
        demo={demo}
      />
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-[min(100%,420px)] flex-[3_1_420px] flex-col gap-5">
          <Panel title="Profile" action={isNew ? <NewBadge /> : undefined}>
            <dl className="grid grid-cols-2 gap-4 px-[18px] py-4 sm:grid-cols-4">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <dt className="text-muted text-xs">{label}</dt>
                  <dd className="text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Offers">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th scope="col" className={th}>
                      Offer
                    </th>
                    <th scope="col" className={th}>
                      Code
                    </th>
                    <th scope="col" className={th}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((o) => (
                    <tr key={o.id}>
                      <th scope="row" className={`${td} text-left font-normal`}>
                        {o.title}
                      </th>
                      <td className={`${td} font-display font-bold tracking-wide`}>{o.code}</td>
                      <td className={td}>
                        {o.redeemedAt
                          ? `Redeemed ${formatShortDate(o.redeemedAt)}`
                          : isExpired(o.expiresAt, demo.now)
                            ? `Expired ${formatShortDate(o.expiresAt)}`
                            : daysLeft(o.expiresAt, demo.now) === 0
                              ? 'Active · last day'
                              : `Active · ${daysLeft(o.expiresAt, demo.now)} days left`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Ratings">
            {ratings.length === 0 ? (
              <p className="text-muted px-[18px] py-5 text-sm">No rating yet.</p>
            ) : (
              <ul>
                {ratings.map((r) => (
                  <li
                    key={r.id}
                    className="border-bubble flex flex-col gap-1 border-b px-[18px] py-3.5 last:border-b-0"
                  >
                    <span className="text-sm font-medium">
                      {r.stars} star{r.stars === 1 ? '' : 's'} ·{' '}
                      <span className="text-muted font-normal">
                        {r.sentToGoogle
                          ? 'sent to Google'
                          : r.feedback
                            ? 'private feedback'
                            : 'rated'}{' '}
                        · {formatShortDate(r.createdAt)}
                      </span>
                    </span>
                    {r.feedback && <p className="text-ink-2 text-sm">“{r.feedback}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="min-w-[min(100%,300px)] flex-[2_1_300px]">
          <TextsPanel
            name={guest.firstName}
            texts={texts}
            expiresAt={welcome?.expiresAt}
            phoneHref={isNew ? '/me/texts' : undefined}
          />
        </div>
      </div>
    </>
  )
}
