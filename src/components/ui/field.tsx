import type { ComponentProps, ReactNode } from 'react'

export const inputStyles =
  'border-line bg-surface text-ink h-12 w-full rounded-xl border px-3.5 text-[15px] transition-colors hover:border-line-strong aria-invalid:border-bad'

type FieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  children: (aria: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode
}

/** Label, control and an error or hint wired up for screen readers. */
export function Field({ id, label, error, hint, children }: FieldProps) {
  const messageId = error || hint ? `${id}-message` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-ink-2 text-[13px] font-medium">
        {label}
      </label>
      {children({
        id,
        ...(error && { 'aria-invalid': true as const }),
        ...(messageId && { 'aria-describedby': messageId }),
      })}
      {(error || hint) && (
        <p id={messageId} className={`text-[13px] ${error ? 'text-bad' : 'text-muted'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={`${inputStyles} ${props.className ?? ''}`} />
}

export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={`${inputStyles} ${props.className ?? ''}`} />
}
