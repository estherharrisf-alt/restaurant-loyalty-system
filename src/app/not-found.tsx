import { CustomerScreen } from '@/components/customer/screen'
import { LinkButton } from '@/components/ui/button'
import { BrandMark } from '@/components/ui/brand'

export default function NotFound() {
  return (
    <CustomerScreen className="justify-center gap-5 px-6 py-10">
      <BrandMark />
      <h1 className="font-display text-[28px] leading-tight font-bold">
        We can&apos;t find that page
      </h1>
      <p className="text-muted text-[15px] leading-normal">
        The link may be old, or the demo may have been reset overnight. Start again from the
        beginning, or scan the QR code on your table.
      </p>
      <div className="flex flex-col gap-2.5">
        <LinkButton href="/">Back to the start</LinkButton>
        <LinkButton href="/t/4" variant="secondary">
          Open table 4
        </LinkButton>
      </div>
    </CustomerScreen>
  )
}
