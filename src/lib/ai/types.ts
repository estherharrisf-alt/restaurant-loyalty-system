import type { MenuItem } from '@/lib/db/schema'

/** What every engine returns. `text` may use **bold**; `itemIds` render as menu cards. */
export type MenuAnswer = {
  text: string
  itemIds: string[]
  source: 'claude' | 'scripted'
}

/** What the assistant knows about the guest asking. */
export type GuestInfo = {
  firstName?: string
  /** True while the guest's free-appetizer code is unused and unexpired. */
  freeStarter: boolean
  freeStarterUsed: boolean
  code?: string
}

export type ChatTurn = { role: 'user' | 'assistant'; text: string }

export type MenuData = Pick<
  MenuItem,
  'id' | 'name' | 'category' | 'priceCents' | 'description' | 'highlight' | 'tags' | 'allergens'
>

export const ALLERGY_NOTE = 'For a serious allergy, please confirm with your server.'

export function formatPrice(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`
}
