'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const IDLE_AFTER_MS = 10 * 60 * 1000

/**
 * Re-renders the page's server data every few seconds so it looks live (no websockets).
 * Pauses while the tab is hidden and after 10 minutes without input, which keeps the
 * free database from staying awake when a tab is left open.
 */
export function AutoRefresh({ intervalMs = 3000 }: { intervalMs?: number }) {
  const router = useRouter()
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    let lastInput = Date.now()
    const onInput = () => {
      lastInput = Date.now()
      setIdle(false)
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'focus'] as const
    events.forEach((e) => window.addEventListener(e, onInput, { passive: true }))

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastInput > IDLE_AFTER_MS) {
        setIdle(true)
        return
      }
      router.refresh()
    }, intervalMs)

    return () => {
      window.clearInterval(timer)
      events.forEach((e) => window.removeEventListener(e, onInput))
    }
  }, [router, intervalMs])

  if (!idle) return null
  return (
    <button
      type="button"
      onClick={() => {
        setIdle(false)
        router.refresh()
      }}
      className="bg-ink text-bg fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2.5 text-sm font-medium shadow-lg"
    >
      Live updates paused · Resume
    </button>
  )
}
