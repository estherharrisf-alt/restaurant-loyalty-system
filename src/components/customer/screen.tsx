import type { ReactNode } from 'react'
import { ThemeToggle } from '@/components/ui/theme-toggle'

/** The phone-width column every customer screen sits in. */
export function CustomerScreen({
  children,
  className = 'gap-5 px-5 pt-5 pb-7',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <main className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col ${className}`}>
      {children}
    </main>
  )
}

/** "Sinkor Bistro · Table 4" header from the mock-ups, plus the theme toggle. */
export function CustomerHeader({
  table,
  name = 'Sinkor Bistro',
}: {
  table?: number
  name?: string
}) {
  return (
    <header className="flex min-h-[46px] items-center gap-2">
      <span className="font-display mr-auto text-xl font-bold">{name}</span>
      {table !== undefined && (
        <span className="border-line text-muted rounded-full border px-3 py-1.5 text-xs">
          Table {table}
        </span>
      )}
      <ThemeToggle />
    </header>
  )
}

/** Shown while per-visitor data streams in. */
export function ScreenSkeleton({ blocks = 3 }: { blocks?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: blocks }, (_, i) => (
        <div
          key={i}
          className={`bg-chip animate-pulse rounded-[20px] ${i === 0 ? 'h-40' : 'h-20'}`}
        />
      ))}
    </div>
  )
}
