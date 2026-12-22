import Link from 'next/link'
import type { ComponentProps } from 'react'

const base =
  'inline-flex items-center justify-center gap-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60'

/** Button looks from the mock-ups. */
export const buttonStyles = {
  primary: `${base} bg-accent text-on-accent h-[52px] rounded-[14px] px-5 text-base font-semibold hover:brightness-95`,
  secondary: `${base} border-line text-ink hover:border-line-strong h-12 rounded-[14px] border px-5 text-[15px] font-medium`,
  dark: `${base} bg-ink text-bg h-12 rounded-[14px] px-5 text-[15px] font-semibold hover:opacity-90`,
  ghost: `${base} text-muted hover:text-ink h-11 rounded-xl px-4 text-sm`,
}

type Variant = keyof typeof buttonStyles

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button className={`${buttonStyles[variant]} ${className}`} {...props} />
}

export function LinkButton({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${buttonStyles[variant]} ${className}`} {...props} />
}
