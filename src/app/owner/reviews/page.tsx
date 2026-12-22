import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { NewBadge, Panel, StatTile } from '@/components/owner/parts'
import { RatingBars } from '@/components/owner/rating-bars'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { StarIcon } from '@/components/ui/icons'
import { loadOwnerData } from '@/lib/db/queries/owner'
import { headlineStats } from '@/lib/owner/stats'
import { formatShortDate } from '@/lib/demo/clock'
import { getDemoContext } from '@/lib/demo/session'

export const metadata: Metadata = { title: 'Reviews and feedback' }

export default function ReviewsPage() {
  return (
    <>
      <Suspense fallback={<OwnerSkeleton />}>
        <Reviews />
      </Suspense>
      <AutoRefresh />
    </>
  )
}

async function Reviews() {
  const demo = await getDemoContext()
  const data = await loadOwnerData(demo.session.id)
  const stats = headlineStats(data, demo.now)
  const latest = data.rows.flatMap((r) => (r.latestRating ? [r.latestRating] : []))
  const counts: Record<number, number> = {}
  for (const r of latest) counts[r.stars] = (counts[r.stars] ?? 0) + 1
  const privateNotes = data.ratings.filter((r) => r.feedback && !r.sentToGoogle)
  const mine = new Set(data.rows.filter((r) => r.isNew).map((r) => r.guest.id))

  return (
    <>
      <PageHeader
        title="Reviews and feedback"
        subtitle="Happy guests are sent to Google. Unhappy guests talk to you privately first."
        demo={demo}
      />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatTile
          label="Average rating"
          value={stats.averageRating === null ? '-' : stats.averageRating.toFixed(1)}
          note={`from ${latest.length} guests`}
        />
        <StatTile
          label="Sent to Google"
          value={String(stats.sentToGoogle)}
          note="4 and 5 star guests"
        />
        <StatTile
          label="Private notes"
          value={String(privateNotes.length)}
          note="1 to 3 star guests"
        />
        <StatTile
          label="Kept off Google"
          value={String(latest.filter((r) => r.stars <= 3).length)}
          note="low scores handled in private"
        />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Panel title="Ratings" className="min-w-[min(100%,300px)] flex-[2_1_300px]">
          <RatingBars counts={counts} />
        </Panel>
        <Panel title="Latest feedback" className="min-w-[min(100%,420px)] flex-[3_1_420px]">
          <ul>
            {data.ratings.slice(0, 12).map((r) => (
              <li
                key={r.id}
                className="border-bubble flex flex-col gap-1.5 border-b px-[18px] py-3.5 last:border-b-0"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{r.firstName}</span>
                  {mine.has(r.customerId) && <NewBadge />}
                  <span className="text-star inline-flex" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <StarIcon
                        key={i}
                        size={14}
                        filled={i <= r.stars}
                        className={i <= r.stars ? '' : 'text-line-strong'}
                      />
                    ))}
                  </span>
                  <span className="sr-only">{r.stars} out of 5 stars</span>
                  <span className="text-muted ml-auto text-xs">
                    {r.sentToGoogle ? 'Sent to Google' : r.feedback ? 'Private' : 'Rated'} ·{' '}
                    {formatShortDate(r.createdAt)}
                  </span>
                </div>
                {r.feedback && <p className="text-ink-2 text-sm">“{r.feedback}”</p>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
