'use client'

import { useTransition } from 'react'
import { advanceClock } from '@/actions/clock'
import { Button } from '@/components/ui/button'

export function FastForwardButton({ days }: { days: 1 | 7 | 14 }) {
  const [pending, start] = useTransition()
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={pending}
      onClick={() => start(() => advanceClock(days))}
    >
      {pending ? 'Moving the clock…' : `Fast-forward ${days} days`}
    </Button>
  )
}
