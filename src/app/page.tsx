import { Suspense } from 'react'
import { signIn } from '@/actions/auth'
import { BrandMark } from '@/components/ui/brand'
import { ChartIcon, ChevronRightIcon, GiftBowIcon, PhoneIcon } from '@/components/ui/icons'
import { NextPathField } from '@/components/ui/next-path-field'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import type { Role } from '@/lib/demo/cookies'

const ROLE_OPTIONS: { role: Role; title: string; text: string; Icon: typeof PhoneIcon }[] = [
  {
    role: 'customer',
    title: 'Customer',
    text: 'Be Mary: scan, join, chat with the menu',
    Icon: PhoneIcon,
  },
  { role: 'owner', title: 'Owner', text: 'See customers, offers and texts live', Icon: ChartIcon },
  { role: 'waiter', title: 'Waiter', text: "Redeem a customer's code", Icon: GiftBowIcon },
]

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col gap-8 px-6 pt-14 pb-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="font-display text-lg font-bold">Corex Loyalty</span>
          <span className="border-line text-accent-text ml-auto rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em]">
            DEMO
          </span>
          <ThemeToggle />
        </div>
        <h1 className="font-display mt-4 text-[34px] leading-[1.1] font-bold">
          One scan.
          <br />A customer for life.
        </h1>
        <p className="text-muted text-[15px] leading-normal">
          Explore Sinkor Bistro, a sample restaurant. Pick a role to sign in instantly.
        </p>
      </header>

      <section aria-label="Sign in as" className="flex flex-col gap-3">
        {ROLE_OPTIONS.map(({ role, title, text, Icon }) => (
          <form key={role} action={signIn}>
            <input type="hidden" name="role" value={role} />
            <Suspense>
              <NextPathField />
            </Suspense>
            <button
              type="submit"
              className="border-line bg-surface text-ink hover:border-line-strong flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition-colors"
            >
              <span className="bg-chip text-accent-text flex size-11 flex-none items-center justify-center rounded-xl">
                <Icon size={22} />
              </span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-base leading-tight font-semibold">{title}</span>
                <span className="text-muted text-[13px] leading-tight">{text}</span>
              </span>
              <ChevronRightIcon size={18} className="text-muted" />
            </button>
          </form>
        ))}
      </section>

      <form action={signIn} className="-mt-4">
        <input type="hidden" name="role" value="owner" />
        <input type="hidden" name="next" value="/presenter" />
        <button
          type="submit"
          className="text-accent-text min-h-11 text-sm font-medium underline-offset-2 hover:underline"
        >
          Pitching on a laptop? Open presenter mode
        </button>
      </form>

      <footer className="border-line mt-auto flex flex-col gap-2 border-t pt-4">
        <p className="text-muted text-[13px] leading-normal">
          Sample data only. Texts are simulated on screen and never sent. The demo resets every
          night.
        </p>
        <p className="text-muted text-xs">Built by Corex Digital Solutions</p>
      </footer>
    </main>
  )
}
