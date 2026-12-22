import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OwnerSkeleton, PageHeader } from '@/components/owner/page-header'
import { Panel, td, th } from '@/components/owner/parts'
import { aiMode } from '@/lib/ai/engine'
import { formatPrice } from '@/lib/ai/types'
import { getMenu } from '@/lib/db/queries/restaurant'
import { getDemoContext } from '@/lib/demo/session'

export const metadata: Metadata = { title: 'Menu for the AI' }

const COURSES = [
  ['starter', 'Starters'],
  ['main', 'Mains'],
  ['dessert', 'Desserts'],
  ['drink', 'Drinks'],
] as const

export default function MenuPage() {
  return (
    <Suspense fallback={<OwnerSkeleton />}>
      <Menu />
    </Suspense>
  )
}

async function Menu() {
  const [demo, menu] = await Promise.all([getDemoContext(), getMenu()])
  const live = aiMode() === 'claude'
  return (
    <>
      <PageHeader
        title="Menu for the AI"
        subtitle="The AI menu answers guests from this data only: names, prices, descriptions, tags and allergens."
        demo={demo}
      />
      <section
        aria-label="AI mode"
        className="border-line bg-surface flex flex-wrap items-center gap-3 rounded-2xl border px-[18px] py-4"
      >
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${live ? 'bg-accent text-on-accent' : 'border-line-strong text-ink-2 border'}`}
        >
          {live ? 'Live Claude' : 'Demo answers'}
        </span>
        <p className="text-ink-2 min-w-0 flex-1 text-sm">
          {live
            ? 'Guests get live answers from Claude, limited to this menu. If Claude is unreachable, scripted answers built from the same data take over.'
            : 'No Claude API key is set, so guests get scripted answers built from this menu. Add ANTHROPIC_API_KEY in Vercel to switch to live Claude; no code change needed.'}
        </p>
      </section>
      {COURSES.map(([course, label]) => {
        const items = menu.filter((m) => m.category === course)
        return (
          <Panel key={course} title={`${label} (${items.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th scope="col" className={th}>
                      Dish
                    </th>
                    <th scope="col" className={th}>
                      Price
                    </th>
                    <th scope="col" className={th}>
                      Description
                    </th>
                    <th scope="col" className={th}>
                      Tags
                    </th>
                    <th scope="col" className={th}>
                      Allergens
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((m) => (
                    <tr key={m.id}>
                      <th scope="row" className={`${td} text-left font-medium`}>
                        {m.name}
                      </th>
                      <td className={td}>{formatPrice(m.priceCents)}</td>
                      <td className={`${td} text-muted min-w-[260px] whitespace-normal`}>
                        {m.description}
                      </td>
                      <td className={td}>{m.tags.join(', ') || '-'}</td>
                      <td className={td}>{m.allergens.join(', ') || 'none listed'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )
      })}
    </>
  )
}
