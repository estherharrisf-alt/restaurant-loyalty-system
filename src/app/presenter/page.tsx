import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PresenterStage } from '@/components/presenter/stage'
import { demoSessionId } from '@/lib/demo/session'
import { qrSvg } from '@/lib/qr'
import { siteUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Presenter mode' }

export default function PresenterPage() {
  return (
    <Suspense fallback={<div className="bg-bg h-dvh" aria-busy="true" aria-label="Loading" />}>
      <Presenter />
    </Suspense>
  )
}

async function Presenter() {
  const token = await demoSessionId()
  const joinUrl = `${siteUrl()}/join/${token}`
  return <PresenterStage joinUrl={joinUrl} qr={await qrSvg(joinUrl, 180)} />
}
