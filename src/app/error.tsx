'use client' // Error boundaries must be Client Components

import Link from 'next/link'
import { useEffect } from 'react'
import { BrandMark } from '@/components/ui/brand'
import { Button, buttonStyles } from '@/components/ui/button'

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center gap-5 px-6 py-10">
      <BrandMark />
      <h1 className="font-display text-[28px] leading-tight font-bold">Something went wrong</h1>
      <p className="text-muted text-[15px] leading-normal">
        This screen didn&apos;t load. It&apos;s usually a brief connection hiccup. Try again, or go
        back to the start.
      </p>
      <div className="flex flex-col gap-2.5">
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
        <Link href="/" className={buttonStyles.secondary}>
          Back to the start
        </Link>
      </div>
    </main>
  )
}
