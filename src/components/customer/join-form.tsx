'use client'

import { useActionState } from 'react'
import { joinAction, type JoinState } from '@/actions/guest'
import { Button } from '@/components/ui/button'
import { Field, Input, Select } from '@/components/ui/field'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

type Prefill = { firstName: string; phone: string; birthdayMonth: string }

export function JoinForm({
  table,
  prefill,
  referralCode,
}: {
  table: number
  prefill?: Prefill
  referralCode?: string
}) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinAction, {})
  const value = (key: keyof Prefill) => state.values?.[key] ?? prefill?.[key] ?? ''

  return (
    <form action={action} className="flex flex-1 flex-col gap-5" noValidate>
      <input type="hidden" name="table" value={table} />
      {referralCode && <input type="hidden" name="ref" value={referralCode} />}
      <div className="flex flex-col gap-3.5">
        <Field id="firstName" label="First name" error={state.errors?.firstName}>
          {(aria) => (
            <Input
              {...aria}
              name="firstName"
              autoComplete="given-name"
              placeholder="Your first name"
              defaultValue={value('firstName')}
              maxLength={40}
              required
            />
          )}
        </Field>
        <Field id="phone" label="Phone number" error={state.errors?.phone}>
          {(aria) => (
            <Input
              {...aria}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+231 77 000 0000"
              defaultValue={value('phone')}
              maxLength={25}
              required
            />
          )}
        </Field>
        <Field
          id="birthdayMonth"
          label="Birthday month (for a birthday treat)"
          error={state.errors?.birthdayMonth}
        >
          {(aria) => (
            <Select {...aria} name="birthdayMonth" defaultValue={value('birthdayMonth')} required>
              <option value="" disabled>
                Choose a month
              </option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <Button type="submit" disabled={pending} aria-disabled={pending}>
          {pending ? 'Unlocking…' : 'Unlock my gift'}
        </Button>
        <p className="text-muted text-center text-xs leading-normal" aria-live="polite">
          {state.errors?.form ?? 'Demo: any number works and no text is ever sent.'}
        </p>
      </div>
    </form>
  )
}
