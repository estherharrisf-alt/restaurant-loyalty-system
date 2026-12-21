'use client'

import { useSearchParams } from 'next/navigation'

/** Carries ?next= through the sign-in form so a guarded page sends you back after sign-in. */
export function NextPathField() {
  const next = useSearchParams().get('next')
  return next ? <input type="hidden" name="next" value={next} /> : null
}
