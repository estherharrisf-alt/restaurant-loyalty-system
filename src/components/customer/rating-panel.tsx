'use client'

import { useActionState, useState, useTransition } from 'react'
import { feedbackAction, googleReviewAction, rateAction, type FeedbackState } from '@/actions/guest'
import { Button, LinkButton } from '@/components/ui/button'
import { CheckCircleIcon, StarIcon } from '@/components/ui/icons'

type Props = { firstName: string; initialStars: number; initialFeedbackSent: boolean }

export function RatingPanel({ firstName, initialStars, initialFeedbackSent }: Props) {
  const [stars, setStars] = useState(initialStars)
  const [saving, startSaving] = useTransition()

  function choose(value: number) {
    setStars(value)
    startSaving(() => rateAction(value))
  }

  return (
    <>
      <div className="mt-6 flex flex-col gap-2 text-center">
        <h1 className="font-display text-[28px] leading-[1.2] font-bold">
          How was your meal, {firstName}?
        </h1>
        <p className="text-muted text-sm">Tap a star. Try a low score to see the private path.</p>
      </div>

      <div role="group" aria-label="Your rating" className="flex justify-center gap-1.5">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={stars === value}
            aria-label={`${value} star${value === 1 ? '' : 's'}`}
            className={`flex size-14 items-center justify-center rounded-xl transition-transform active:scale-90 ${value <= stars ? 'text-star' : 'text-line-strong'}`}
          >
            <StarIcon size={40} filled={value <= stars} />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {stars > 0 ? `You rated ${stars} out of 5${saving ? ', saving' : ''}.` : ''}
      </p>

      {stars >= 4 && <GoogleCard />}
      {stars > 0 && stars <= 3 && (
        // key: a new low score starts a fresh form.
        <FeedbackCard
          key={stars}
          stars={stars}
          alreadySent={initialFeedbackSent && stars === initialStars}
        />
      )}
    </>
  )
}

function GoogleCard() {
  return (
    <section className="border-line bg-surface flex flex-col gap-3.5 rounded-[18px] border p-5">
      <h2 className="text-[17px] font-semibold">Glad you enjoyed it!</h2>
      <p className="text-muted text-sm leading-normal">
        A Google review helps a small restaurant more than anything. It takes 30 seconds.
      </p>
      <form action={googleReviewAction}>
        <Button type="submit" className="w-full">
          Post a Google review
        </Button>
      </form>
      <p className="text-muted text-center text-xs">
        Demo: opens a sample page, nothing is posted.
      </p>
    </section>
  )
}

function FeedbackCard({ stars, alreadySent }: { stars: number; alreadySent: boolean }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(feedbackAction, {
    sent: alreadySent,
  })

  if (state.sent) {
    return (
      <section
        className="border-line bg-surface flex flex-col gap-3.5 rounded-[18px] border p-5"
        aria-live="polite"
      >
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <CheckCircleIcon size={20} className="text-good" />
          Thank you for telling us
        </h2>
        <p className="text-muted text-sm leading-normal">
          Your note went privately to the owner, not to Google. They read every one.
        </p>
        <LinkButton href="/me/texts" variant="secondary">
          See your texts from Sinkor Bistro
        </LinkButton>
      </section>
    )
  }

  return (
    <form
      action={action}
      className="border-line bg-surface flex flex-col gap-3.5 rounded-[18px] border p-5"
      noValidate
    >
      <input type="hidden" name="stars" value={stars} />
      <h2 className="text-[17px] font-semibold">Sorry it wasn&apos;t perfect</h2>
      <label htmlFor="feedback" className="text-muted text-sm leading-normal">
        Tell the owner what went wrong. This stays private and goes straight to them.
      </label>
      <textarea
        id="feedback"
        name="feedback"
        rows={4}
        maxLength={1000}
        required
        placeholder="The food was great but…"
        aria-invalid={state.errors?.feedback ? true : undefined}
        aria-describedby={state.errors?.feedback ? 'feedback-error' : undefined}
        className="border-line bg-surface text-ink aria-invalid:border-bad hover:border-line-strong w-full resize-none rounded-xl border px-3.5 py-3 text-[15px]"
      />
      {state.errors?.feedback && (
        <p id="feedback-error" className="text-bad text-[13px]">
          {state.errors.feedback}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send privately to the owner'}
      </Button>
    </form>
  )
}
