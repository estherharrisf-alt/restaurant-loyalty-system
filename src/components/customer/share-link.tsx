'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function ShareLink({ url, firstName }: { url: string; firstName: string }) {
  const [status, setStatus] = useState('')

  async function share() {
    const text = `${firstName} invited you to Sinkor Bistro: your first appetizer is on us.`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Sinkor Bistro', text, url })
        return
      } catch {
        // Cancelled or unavailable: fall back to copying.
      }
    }
    await copy()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Link copied.')
    } catch {
      setStatus('Copy the link above to share it.')
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="border-line bg-bg text-ink-2 rounded-xl border px-3.5 py-3 text-sm break-all">
        {url}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <Button type="button" onClick={share}>
          Share
        </Button>
        <Button type="button" variant="secondary" onClick={copy} className="h-[52px]">
          Copy link
        </Button>
      </div>
      <p className="text-muted text-xs" role="status" aria-live="polite">
        {status || 'Demo: nothing is sent; the link just opens this demo.'}
      </p>
    </div>
  )
}
