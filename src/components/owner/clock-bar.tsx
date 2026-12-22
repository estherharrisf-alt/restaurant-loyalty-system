'use client'

import { useEffect, useState, useTransition } from 'react'
import { advanceClock, resetDemo } from '@/actions/clock'

const step =
  'border-line bg-bg text-ink hover:border-line-strong h-11 rounded-[10px] border px-3.5 text-[13px] transition-colors disabled:opacity-60'

/** "Demo clock Dec 21 (today)" with +1 day, +7 days, Fast-forward 14 days and Reset. */
export function ClockBar({ dateLabel, offsetLabel }: { dateLabel: string; offsetLabel: string }) {
  const [pending, start] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!confirming) return
    const t = window.setTimeout(() => setConfirming(false), 4000)
    return () => window.clearTimeout(t)
  }, [confirming])

  function move(days: 1 | 7 | 14) {
    start(async () => {
      await advanceClock(days)
      setStatus(`Demo clock moved forward ${days} day${days === 1 ? '' : 's'}.`)
    })
  }

  function reset() {
    if (!confirming) return setConfirming(true)
    setConfirming(false)
    start(async () => {
      await resetDemo()
      setStatus('Demo reset. The clock is back to today and your guests were removed.')
    })
  }

  return (
    <div
      role="group"
      aria-label="Demo clock"
      aria-busy={pending}
      className="border-line bg-surface flex flex-wrap items-center gap-2 rounded-[14px] border p-2"
    >
      <span className="text-ink-2 px-2 text-[13px]">
        Demo clock{' '}
        <b className="text-ink">
          {dateLabel} ({offsetLabel || 'today'})
        </b>
      </span>
      <button type="button" className={step} disabled={pending} onClick={() => move(1)}>
        +1 day
      </button>
      <button type="button" className={step} disabled={pending} onClick={() => move(7)}>
        +7 days
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => move(14)}
        className="bg-accent text-on-accent h-11 rounded-[10px] px-3.5 text-[13px] font-semibold transition hover:brightness-95 disabled:opacity-60"
      >
        Fast-forward 14 days
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={reset}
        className={`h-11 rounded-[10px] px-3 text-[13px] transition-colors ${confirming ? 'text-bad border-bad border font-semibold' : 'text-muted hover:text-ink'}`}
      >
        {confirming ? 'Confirm reset' : 'Reset'}
      </button>
      <span className="sr-only" aria-live="polite">
        {confirming ? 'Press again to reset the demo.' : status}
      </span>
    </div>
  )
}
