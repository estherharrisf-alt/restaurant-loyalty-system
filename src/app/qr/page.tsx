import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { PrintButton } from '@/components/owner/print-button'
import { ChevronLeftIcon, ScanIcon } from '@/components/ui/icons'
import { qrSvg } from '@/lib/qr'
import { siteUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Table QR cards' }

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8]

export default function QrCardsPage() {
  return (
    <main className="mx-auto flex max-w-[900px] flex-col gap-6 px-4 py-6 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link
          href="/owner"
          className="text-muted hover:text-ink inline-flex min-h-11 items-center gap-1 text-sm"
        >
          <ChevronLeftIcon size={16} /> Dashboard
        </Link>
        <div className="mr-auto flex flex-col">
          <h1 className="font-display text-[28px] leading-tight font-bold">Table QR cards</h1>
          <p className="text-muted text-sm">
            Eight cards on one A4 page. Each opens the welcome gift for its table.
          </p>
        </div>
        <PrintButton />
      </div>
      <Suspense fallback={<div className="bg-chip h-96 animate-pulse rounded-2xl" />}>
        <Cards />
      </Suspense>
    </main>
  )
}

async function Cards() {
  const base = siteUrl()
  const cards = await Promise.all(
    TABLES.map(async (table) => ({
      table,
      url: `${base}/t/${table}`,
      svg: await qrSvg(`${base}/t/${table}`, 150),
    })),
  )
  return (
    <ul className="qr-sheet grid grid-cols-2 gap-4 print:gap-0">
      {cards.map(({ table, url, svg }) => (
        // Cards stay light on paper and on screen so every camera reads them.
        <li
          key={table}
          className="qr-card flex break-inside-avoid flex-col items-center gap-2 rounded-2xl border border-[#DCE3E1] bg-white p-5 text-center text-[#0E1514] print:rounded-none print:border-dashed"
        >
          <p className="font-display text-lg font-bold">Sinkor Bistro</p>
          <p className="text-sm font-semibold text-[#19746A]">Your first appetizer is on us</p>
          <div
            role="img"
            aria-label={`QR code for table ${table}`}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <p className="text-sm">Scan with your camera · no app needed</p>
          <p className="font-display text-2xl font-bold">Table {table}</p>
          <p className="flex items-center gap-1 text-[11px] text-[#566563]">
            <ScanIcon size={12} /> Corex Loyalty ·{' '}
            <span className="break-all">{url.replace(/^https?:\/\//, '')}</span>
          </p>
        </li>
      ))}
    </ul>
  )
}
