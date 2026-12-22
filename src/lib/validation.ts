import { z } from 'zod'

// Shared server-side validation. Every Server Action and route parses input with these.

export const tableSchema = z.coerce.number().int().min(1).max(99)

export const joinSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Please enter your first name.')
    .max(40, 'Please keep your name under 40 characters.')
    .regex(/^[\p{L}][\p{L}\p{M}' .-]*$/u, 'Please use letters only.'),
  // Free-form in the demo: any number works, as long as it looks like a phone number.
  phone: z
    .string()
    .trim()
    .min(1, 'Please enter a phone number.')
    .max(25, 'That phone number is too long.')
    .regex(/^\+?[\d\s().-]+$/, 'Please use digits only.')
    .refine((v) => v.replace(/\D/g, '').length >= 4, 'Please enter at least 4 digits.'),
  birthdayMonth: z.coerce
    .number({ message: 'Please choose your birthday month.' })
    .int()
    .min(1, 'Please choose your birthday month.')
    .max(12),
  table: tableSchema,
})

export const starsSchema = z.coerce.number().int().min(1).max(5)

export const feedbackSchema = z.object({
  stars: z.coerce.number().int().min(1).max(3),
  feedback: z
    .string()
    .trim()
    .min(3, 'Please tell us a little more.')
    .max(1000, 'Please keep it under 1,000 characters.'),
})

export const askSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Please type a question.')
    .max(300, 'Please keep questions under 300 characters.'),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(2000) }))
    .max(40)
    .default([])
    .transform((turns) => turns.slice(-6)), // only recent context is sent to Claude
})

export type FieldErrors<T extends string> = Partial<Record<T, string>>

/** First message per field, for showing next to inputs. */
export function fieldErrors<T extends string>(error: z.ZodError): FieldErrors<T> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    out[key] ??= issue.message
  }
  return out as FieldErrors<T>
}
