'use server'

import { eq } from 'drizzle-orm'
import { refresh } from 'next/cache'
import { db } from '@/lib/db/client'
import { demoSession } from '@/lib/db/schema'
import { getDemoContext } from '@/lib/demo/session'
import { fieldErrors, settingsSchema, type FieldErrors } from '@/lib/validation'

export type SettingsState = { saved?: boolean; errors?: FieldErrors<string> }

/** Saves the owner's offer and text edits for this visitor's demo only. */
export async function saveSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errors: fieldErrors(parsed.error) }
  const { title, description, validityDays, ...templates } = parsed.data
  const { session } = await getDemoContext()
  await db
    .update(demoSession)
    .set({ settings: { offer: { title, description, validityDays }, templates } })
    .where(eq(demoSession.id, session.id))
  refresh()
  return { saved: true }
}

export async function resetSettingsAction(): Promise<SettingsState> {
  const { session } = await getDemoContext()
  await db.update(demoSession).set({ settings: {} }).where(eq(demoSession.id, session.id))
  refresh()
  return { saved: true }
}
