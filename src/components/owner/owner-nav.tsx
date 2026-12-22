'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/actions/auth'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const TOOLS = [
  { href: '/presenter', label: 'Presenter mode' },
  { href: '/qr', label: 'Table QR cards' },
]

const LINKS = [
  { href: '/owner', label: 'Overview' },
  { href: '/owner/customers', label: 'Customers' },
  { href: '/owner/offers', label: 'Offers and texts' },
  { href: '/owner/reviews', label: 'Reviews and feedback' },
  { href: '/owner/menu', label: 'Menu for the AI' },
]

function isActive(pathname: string, href: string) {
  return href === '/owner' ? pathname === href : pathname.startsWith(href)
}

/** Highlights the current page; reads the URL, so it renders inside <Suspense>. */
export function OwnerNav() {
  return <OwnerNavView pathname={usePathname()} />
}

/** Side menu on wide screens; a scrollable row of links on narrow ones. */
export function OwnerNavView({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Owner menu"
      className="border-bubble embedded:hidden flex flex-col gap-1.5 border-b px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-[240px] lg:flex-none lg:border-r lg:border-b-0 lg:py-6"
    >
      <div className="flex items-center gap-2 px-3 lg:mb-4 lg:block">
        <div className="mr-auto flex flex-col">
          <span className="font-display text-lg font-bold">Sinkor Bistro</span>
          <span className="text-muted text-xs">Owner · demo data</span>
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <SignOut />
        </div>
      </div>
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href)
          return (
            <li key={link.href} className="flex-none">
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-[10px] px-3 text-sm whitespace-nowrap transition-colors ${active ? 'bg-chip text-ink font-medium' : 'text-muted hover:text-ink'}`}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
      <ul className="border-bubble mt-2 hidden flex-col gap-1 border-t pt-3 lg:flex">
        {TOOLS.map((tool) => (
          <li key={tool.href}>
            <Link
              href={tool.href}
              className="text-muted hover:text-ink flex min-h-11 items-center rounded-[10px] px-3 text-sm"
            >
              {tool.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto hidden items-center justify-between px-1 lg:flex">
        <SignOut />
        <ThemeToggle />
      </div>
    </nav>
  )
}

function SignOut() {
  return (
    <form action={signOut}>
      <button type="submit" className="text-muted hover:text-ink min-h-11 px-2 text-sm">
        Sign out
      </button>
    </form>
  )
}
