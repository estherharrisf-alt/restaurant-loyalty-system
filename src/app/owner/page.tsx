import { Suspense } from 'react'
import { GuestsTable } from '@/components/owner/guests-table'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { Panel, StatTile } from '@/components/owner/parts'
import { TextsPanel } from '@/components/owner/texts-panel'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { guestTexts, loadOwnerData } from '@/lib/db/queries/owner'
import { currentGuest, headlineStats } from '@/lib/owner/stats'
import { formatRelative } from '@/lib/demo/clock'
import { getDemoContext } from '@/lib/demo/session'
import { fireDueTexts } from '@/lib/loyalty/fire'

export default function OverviewPage() {
  return (
    <>
      <Suspense fallback={<OwnerSkeleton />}>
        <Overview />
      </Suspense>
      <AutoRefresh />
    </>
  )
}

async function Overview() {
  const demo = await getDemoContext()
  await fireDueTexts(demo.session, demo.now)
  const data = await loadOwnerData(demo.session.id)
  const stats = headlineStats(data, demo.now)
  const mary = currentGuest(data)
  const texts = mary ? await guestTexts(mary.guest.id) : []

  const subtitle = mary
    ? `${mary.guest.firstName} joined from table ${mary.guest.tableNumber} ${joinedPhrase(mary.guest.joinedAt, demo.now)}`
    : 'Sample data for Sinkor Bistro. Join as Mary to watch her appear here.'

  return (
    <>
      <PageHeader title="Overview" subtitle={subtitle} demo={demo} />

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <StatTile
          label="Guests joined"
          value={String(stats.joined)}
          note={stats.joinedToday > 0 ? `+${stats.joinedToday} today` : 'None yet today'}
          accentNote={stats.joinedToday > 0}
        />
        <StatTile
          label="Offers redeemed"
          value={String(stats.redeemed)}
          note={`${stats.redeemedPct}% of offers sent`}
        />
        <StatTile
          label="Came back"
          value={String(stats.cameBack)}
          note={`${stats.returnPct}% return rate`}
        />
        <StatTile
          label="Average rating"
          value={stats.averageRating === null ? '-' : stats.averageRating.toFixed(1)}
          note={`${stats.sentToGoogle} sent to Google`}
        />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <Panel title="Latest guests" className="min-w-[min(100%,480px)] flex-[3_1_480px]">
          <GuestsTable rows={data.rows.slice(0, 6)} now={demo.now} />
        </Panel>
        <div className="min-w-[min(100%,300px)] flex-[2_1_300px]">
          <TextsPanel
            name={mary?.guest.firstName}
            texts={texts}
            expiresAt={mary?.welcome?.expiresAt}
            phoneHref="/me/texts"
          />
        </div>
      </div>
    </>
  )
}

/** "a moment ago", "5 min ago", "on Dec 22" */
function joinedPhrase(joinedAt: Date, now: Date): string {
  const relative = formatRelative(joinedAt, now)
  if (relative === 'Just now') return 'a moment ago'
  return relative.endsWith('ago') ? relative : `on ${relative}`
}
