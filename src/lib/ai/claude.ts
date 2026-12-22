import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { ALLERGY_NOTE, formatPrice, type ChatTurn, type GuestInfo, type MenuData } from './types'

export const DEFAULT_MODEL = 'claude-haiku-5-5'

/**
 * Claude is used whenever a key is set: an Anthropic key, or a Vercel AI Gateway key with
 * ANTHROPIC_BASE_URL=https://ai-gateway.vercel.sh. The SDK reads both from the environment,
 * so switching needs no code change.
 */
export function isClaudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)
}

const AnswerSchema = z.object({
  text: z.string(),
  itemIds: z.array(z.string()),
})

let client: Anthropic | null = null
function getClient() {
  // No retries and a short timeout: on any failure the scripted engine answers instead.
  client ??= new Anthropic({ maxRetries: 0, timeout: 8_000 })
  return client
}

/** Stable across requests (the volatile guest details go in a second block). */
export function buildSystemPrompt(menu: MenuData[]): string {
  const menuJson = JSON.stringify(
    menu.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      price: formatPrice(m.priceCents),
      description: m.description,
      tags: m.tags,
      allergens: m.allergens,
    })),
  )
  return `You are Bistro AI, the menu assistant for Sinkor Bistro, a restaurant in Monrovia, Liberia. Guests chat with you on their phone at the table.

Answer only from the menu data below. Rules:
- Never mention a dish, price, ingredient or allergen that is not in the menu data. If the data doesn't say, say you don't know and suggest asking the server.
- "allergens" lists the allergens in each dish. An allergen not listed is not in the recipe, but kitchens handle many ingredients: whenever a guest asks about allergies or intolerances, end with exactly: "${ALLERGY_NOTE}"
- Reply in 1 to 3 short sentences of friendly, neutral standard English. Use the dish names exactly as written, in **bold**. No other formatting, no lists, no emoji.
- Politely decline anything that isn't about the menu (opening hours, bookings, payment, general knowledge, other topics): say you only know the menu and the server can help.
- If the guest has an unused free appetizer, it covers any one starter; mention it when it's relevant.
- Put the ids of the dishes you recommend or discuss in itemIds (at most 4, in the order you mention them). Use [] when no dish applies.

Menu data (prices in US dollars):
${menuJson}`
}

function guestBlock(guest: GuestInfo): string {
  const lines = [`Guest's first name: ${guest.firstName ?? 'unknown'}.`]
  if (guest.freeStarter) lines.push(`The guest has an unused free appetizer, code ${guest.code}.`)
  else if (guest.freeStarterUsed) lines.push('The guest has already used their free appetizer.')
  return lines.join(' ')
}

/** Removes **bold** around anything that isn't a real dish name (a cheap hallucination guard). */
export function sanitizeAnswer(text: string, menu: MenuData[]): string {
  const names = new Set(menu.map((m) => m.name.toLowerCase()))
  return text.replace(/\*\*(.+?)\*\*/g, (match, inner: string) =>
    names.has(inner.toLowerCase()) ? match : inner,
  )
}

export async function claudeAnswer(
  question: string,
  history: ChatTurn[],
  menu: MenuData[],
  guest: GuestInfo,
): Promise<{ text: string; itemIds: string[] }> {
  const response = await getClient().messages.parse({
    model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
    max_tokens: 2048,
    output_config: { effort: 'low', format: zodOutputFormat(AnswerSchema) },
    system: [
      { type: 'text', text: buildSystemPrompt(menu), cache_control: { type: 'ephemeral' } },
      { type: 'text', text: guestBlock(guest) },
    ],
    messages: [
      ...history.slice(-6).map((turn) => ({ role: turn.role, content: turn.text })),
      { role: 'user' as const, content: question },
    ],
  })
  if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
    throw new Error(`No usable answer (stop_reason: ${response.stop_reason})`)
  }
  const ids = new Set(menu.map((m) => m.id))
  return {
    text: sanitizeAnswer(response.parsed_output.text.trim(), menu),
    itemIds: response.parsed_output.itemIds.filter((id) => ids.has(id)).slice(0, 4),
  }
}
