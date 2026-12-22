'use client'

import { useRef, useState, useTransition, type FormEvent } from 'react'
import { checkCodeAction, redeemCodeAction } from '@/actions/waiter'
import { Button } from '@/components/ui/button'
import { AlertCircleIcon, CheckCircleIcon } from '@/components/ui/icons'
import type { CodeLookup } from '@/lib/loyalty/redeem'

const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'Africa/Monrovia',
})
const fmt = (iso?: string) => (iso ? shortDate.format(new Date(iso)) : '')

const MESSAGES: Record<Exclude<CodeLookup['status'], 'valid'>, (r: CodeLookup) => string> = {
  redeemed: (r) => `Already redeemed on ${fmt(r.redeemedAt)}.`,
  expired: (r) => `This code expired on ${fmt(r.expiresAt)}.`,
  not_found: () => "We couldn't find that code. Check the letters with the guest and try again.",
  invalid: () => 'Codes look like MJ-7K24: two letters, a dash, then four letters or numbers.',
  sample: () =>
    "This is one of the sample guests' codes, so it can't be redeemed in the demo. Try the code of a guest who joined in your demo.",
}

type Props = { initialCode: string; initialResult: CodeLookup | null }

export function RedeemPanel({ initialCode, initialResult }: Props) {
  const [code, setCode] = useState(initialCode)
  const [result, setResult] = useState<CodeLookup | null>(initialResult)
  const [justRedeemed, setJustRedeemed] = useState(false)
  const [pending, start] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  function check(event: FormEvent) {
    event.preventDefault()
    if (!code.trim()) return inputRef.current?.focus()
    setJustRedeemed(false)
    start(async () => setResult(await checkCodeAction(code)))
  }

  function redeem() {
    if (!result) return
    start(async () => {
      const after = await redeemCodeAction(result.code)
      setResult(after)
      setJustRedeemed(after.status === 'redeemed')
    })
  }

  function another() {
    setCode('')
    setResult(null)
    setJustRedeemed(false)
    inputRef.current?.focus()
  }

  const ok = result?.status === 'valid'

  return (
    <>
      <form onSubmit={check} className="flex flex-col gap-2" noValidate>
        <label htmlFor="code" className="text-ink-2 text-[13px] font-medium">
          Customer&apos;s code
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="MJ-7K24"
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={result ? 'code-result' : undefined}
            className="border-accent bg-surface text-ink font-display h-14 min-w-0 flex-1 rounded-[14px] border px-4 text-[22px] font-bold tracking-[0.06em]"
          />
          <Button type="submit" variant="dark" disabled={pending} className="h-14 px-[18px]">
            {pending && !result ? 'Checking…' : 'Check'}
          </Button>
        </div>
      </form>

      {result && (
        <section
          id="code-result"
          aria-live="polite"
          className="border-line bg-surface flex flex-col gap-4 rounded-[18px] border p-5"
        >
          <p
            className={`flex items-center gap-2 text-sm font-semibold ${ok || justRedeemed ? 'text-good' : 'text-bad'}`}
          >
            {ok || justRedeemed ? <CheckCircleIcon size={20} /> : <AlertCircleIcon size={20} />}
            {justRedeemed
              ? 'Redeemed'
              : ok
                ? 'Valid code'
                : result.status === 'sample'
                  ? 'Sample guest'
                  : result.status === 'redeemed'
                    ? 'Already used'
                    : result.status === 'expired'
                      ? 'Expired'
                      : 'Not found'}
          </p>

          {result.title && result.firstName && (
            <div className="flex flex-col gap-1">
              <p className="font-display text-[26px] leading-tight font-bold">{result.title}</p>
              <p className="text-muted text-sm">
                For {result.firstName} ·{' '}
                {justRedeemed
                  ? `redeemed ${fmt(result.redeemedAt)}`
                  : `expires ${fmt(result.expiresAt)}`}
              </p>
            </div>
          )}

          {justRedeemed ? (
            <p className="text-ink-2 text-sm leading-normal">
              Enjoy! Visit {result.visits} recorded for {result.firstName}. Their reminder texts
              have been stopped.
            </p>
          ) : (
            !ok && (
              <p className="text-ink-2 text-sm leading-normal">
                {MESSAGES[result.status as Exclude<CodeLookup['status'], 'valid'>](result)}
              </p>
            )
          )}

          {result.visits !== undefined && (
            <dl className="grid grid-cols-2 gap-2.5">
              <div className="bg-bg flex flex-col gap-0.5 rounded-xl p-3">
                <dt className="text-muted text-xs">Visits</dt>
                <dd className="text-lg font-semibold">{result.visits}</dd>
              </div>
              <div className="bg-bg flex flex-col gap-0.5 rounded-xl p-3">
                <dt className="text-muted text-xs">Last rating</dt>
                <dd className="text-lg font-semibold">
                  {result.lastRating
                    ? `${result.lastRating} star${result.lastRating === 1 ? '' : 's'}`
                    : 'None yet'}
                </dd>
              </div>
            </dl>
          )}
        </section>
      )}

      <div className="mt-auto flex flex-col gap-2.5">
        {ok && (
          <Button type="button" onClick={redeem} disabled={pending} className="h-14 text-[17px]">
            {pending ? 'Redeeming…' : 'Mark as redeemed'}
          </Button>
        )}
        {(justRedeemed || (result && !ok)) && (
          <Button type="button" variant="secondary" onClick={another}>
            Check another code
          </Button>
        )}
      </div>
    </>
  )
}
