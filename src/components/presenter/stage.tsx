'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { resetDemo } from '@/actions/clock'
import { BrandMark } from '@/components/ui/brand'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const STEPS = [
  ['Join', 'unlock the gift'],
  ['Ask', 'the AI menu a question'],
  ['Rate', '5 stars, post to Google'],
  ['Time', 'fast-forward 14 days'],
  ['Return', 'Mary returns, redeem'],
] as const

const PHONE = { width: 390, height: 844 }

/** Customer phone and owner dashboard side by side, sharing one demo session. */
export function PresenterStage({ joinUrl, qr }: { joinUrl: string; qr: string }) {
  const [round, setRound] = useState(0) // bump to reload both frames
  const [pending, start] = useTransition()

  function restart() {
    start(async () => {
      await resetDemo()
      setRound((r) => r + 1)
    })
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-line flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
        <BrandMark size={32} />
        <div className="mr-auto flex flex-col leading-tight">
          <h1 className="font-display text-base font-bold">Corex Loyalty</h1>
          <p className="text-muted text-xs">Presenter mode · Sinkor Bistro</p>
        </div>
        <OwnPhone joinUrl={joinUrl} qr={qr} />
        <button
          type="button"
          onClick={restart}
          disabled={pending}
          className="border-line text-ink hover:border-line-strong h-11 rounded-[10px] border px-3.5 text-[13px] disabled:opacity-60"
        >
          {pending ? 'Restarting…' : 'Restart pitch'}
        </button>
        <Link
          href="/owner"
          className="text-muted hover:text-ink flex h-11 items-center px-2 text-[13px]"
        >
          Exit
        </Link>
        <ThemeToggle />
      </header>

      <ol
        aria-label="Pitch script"
        className="border-line flex gap-2 overflow-x-auto border-b px-4 py-2 text-xs"
      >
        {STEPS.map(([title, text], i) => (
          <li
            key={title}
            className="bg-surface border-line flex flex-none items-center gap-2 rounded-full border py-1 pr-3 pl-1"
          >
            <span className="bg-accent text-on-accent flex size-5 items-center justify-center rounded-full text-[11px] font-bold">
              {i + 1}
            </span>
            <b className="font-semibold">{title}</b>
            <span className="text-muted">{text}</span>
          </li>
        ))}
      </ol>

      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <PhoneFrame key={`phone-${round}`} src="/t/4?demo=mary" />
        <iframe
          key={`dash-${round}`}
          src="/owner"
          title="Owner dashboard"
          className="border-line bg-bg min-w-0 flex-1 rounded-2xl border"
        />
      </div>
    </div>
  )
}

/** A 390×844 phone scaled to fit the available height. */
function PhoneFrame({ src }: { src: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.8)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const fit = () => setScale(Math.min(1, (box.clientHeight - 24) / PHONE.height))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={boxRef} className="flex h-full flex-none items-start justify-center">
      <div
        className="overflow-hidden rounded-[44px] border-[12px] border-[#26302F] shadow-xl"
        style={{ width: PHONE.width * scale + 24, height: PHONE.height * scale + 24 }}
      >
        <iframe
          src={src}
          title="Mary's phone (customer and waiter view)"
          className="bg-bg origin-top-left border-0"
          style={{ width: PHONE.width, height: PHONE.height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  )
}

/** "Try it on your own phone": a QR code that joins this same demo. */
function OwnPhone({ joinUrl, qr }: { joinUrl: string; qr: string }) {
  return (
    <details className="relative">
      <summary className="border-line text-ink hover:border-line-strong flex h-11 cursor-pointer list-none items-center rounded-[10px] border px-3.5 text-[13px]">
        Try it on your own phone
      </summary>
      <div className="border-line bg-surface absolute right-0 z-20 mt-2 flex w-64 flex-col items-center gap-3 rounded-2xl border p-4 text-center shadow-xl">
        <div
          className="overflow-hidden rounded-lg"
          role="img"
          aria-label="QR code that opens this demo on your phone"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="text-ink-2 text-xs leading-normal">
          Scan with your phone camera to join this demo as a guest. You&apos;ll appear on the
          dashboard here.
        </p>
        <p className="text-muted text-[11px] break-all">{joinUrl}</p>
      </div>
    </details>
  )
}
