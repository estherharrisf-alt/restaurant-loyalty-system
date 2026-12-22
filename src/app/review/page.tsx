import type { Metadata } from 'next'
import { CustomerHeader, CustomerScreen } from '@/components/customer/screen'
import { LinkButton } from '@/components/ui/button'
import { StarIcon } from '@/components/ui/icons'

export const metadata: Metadata = { title: 'Sample review page' }

/** Stands in for Google's review page. Posting reviews is out of scope for the demo. */
export default function ReviewPlaceholderPage() {
  return (
    <CustomerScreen>
      <CustomerHeader />
      <section className="border-line bg-surface mt-6 flex flex-col items-center gap-4 rounded-[20px] border px-5 py-8 text-center">
        <p className="text-accent-text text-[11px] font-semibold tracking-[0.12em]">SAMPLE PAGE</p>
        <h1 className="font-display text-[26px] leading-[1.2] font-bold">
          This is where Google reviews would open
        </h1>
        <div className="text-star flex gap-1" aria-label="5 out of 5 stars" role="img">
          {[1, 2, 3, 4, 5].map((i) => (
            <StarIcon key={i} size={28} />
          ))}
        </div>
        <p className="text-muted text-sm leading-normal">
          In a real restaurant, happy guests land on Sinkor Bistro&apos;s Google review form with
          one tap. In this demo nothing is posted anywhere.
        </p>
      </section>
      <div className="mt-auto flex flex-col gap-2.5">
        <LinkButton href="/me/texts">See your texts</LinkButton>
        <LinkButton href="/me" variant="ghost">
          Back to the reward card
        </LinkButton>
      </div>
    </CustomerScreen>
  )
}
