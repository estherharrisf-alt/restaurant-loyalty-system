'use client'

import { useActionState, useRef, useTransition } from 'react'
import { resetSettingsAction, saveSettingsAction, type SettingsState } from '@/actions/owner'
import { Button } from '@/components/ui/button'
import { Field, Input, inputStyles } from '@/components/ui/field'
import type { MessageTemplateKey, MessageTemplates, OfferSettings } from '@/lib/db/schema'
import { TEMPLATE_INFO, TEMPLATE_VARIABLES } from '@/lib/loyalty/templates'
import { Panel } from './parts'

// Referral texts stay hidden until referrals are built (a stretch goal).
const EDITABLE: MessageTemplateKey[] = ['welcome', 'reminder', 'last_chance', 'birthday']

export function SettingsForm({
  offer,
  templates,
  edited,
}: {
  offer: OfferSettings
  templates: MessageTemplates
  edited: boolean
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettingsAction, {})
  const [resetting, startReset] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  function restore() {
    startReset(async () => {
      await resetSettingsAction()
      // Fields are uncontrolled: show the restored defaults once the new props arrive.
      requestAnimationFrame(() => formRef.current?.reset())
    })
  }
  const errors = state.errors ?? {}

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-wrap items-start gap-5">
        <Panel title="Welcome offer" className="min-w-[min(100%,320px)] flex-[2_1_320px]">
          <div className="flex flex-col gap-3.5 px-[18px] py-4">
            <Field id="title" label="Offer name" error={errors.title}>
              {(aria) => <Input {...aria} name="title" defaultValue={offer.title} maxLength={40} />}
            </Field>
            <Field id="description" label="What it covers" error={errors.description}>
              {(aria) => (
                <Input
                  {...aria}
                  name="description"
                  defaultValue={offer.description}
                  maxLength={80}
                />
              )}
            </Field>
            <Field
              id="validityDays"
              label="Valid for (days)"
              error={errors.validityDays}
              hint="Reminders go out on day 10 and day 12 while the offer is valid."
            >
              {(aria) => (
                <Input
                  {...aria}
                  name="validityDays"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={60}
                  defaultValue={offer.validityDays}
                  className="max-w-32"
                />
              )}
            </Field>
          </div>
        </Panel>

        <Panel title="Text messages" className="min-w-[min(100%,420px)] flex-[3_1_420px]">
          <div className="flex flex-col gap-4 px-[18px] py-4">
            {EDITABLE.map((key) => (
              <Field
                key={key}
                id={key}
                label={`${TEMPLATE_INFO[key].label} · ${TEMPLATE_INFO[key].when}`}
                error={errors[key]}
              >
                {(aria) => (
                  <textarea
                    {...aria}
                    name={key}
                    rows={2}
                    maxLength={320}
                    defaultValue={templates[key]}
                    className={`${inputStyles} h-auto resize-y py-2.5 leading-normal`}
                  />
                )}
              </Field>
            ))}
            <p className="text-muted text-xs leading-normal">
              Placeholders:{' '}
              {TEMPLATE_VARIABLES.filter((v) => v !== 'referralLink').map((v, i) => (
                <span key={v}>
                  {i > 0 && ', '}
                  <code className="bg-chip text-ink-2 rounded px-1 py-0.5">{`{${v}}`}</code>
                </span>
              ))}
              . They are filled in for each guest when the text is sent.
            </p>
          </div>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending} className="min-w-40">
          {pending ? 'Saving…' : 'Save changes'}
        </Button>
        {edited && (
          <Button type="button" variant="ghost" disabled={resetting} onClick={restore}>
            {resetting ? 'Restoring…' : 'Restore the original wording'}
          </Button>
        )}
        <p className="text-sm" role="status" aria-live="polite">
          {state.saved && !pending ? (
            <span className="text-good">Saved. New guests and new texts use this wording.</span>
          ) : Object.keys(errors).length > 0 ? (
            <span className="text-bad">Please fix the highlighted fields.</span>
          ) : null}
        </p>
      </div>
    </form>
  )
}
