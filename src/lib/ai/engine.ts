import Anthropic from '@anthropic-ai/sdk'
import { claudeAnswer, isClaudeConfigured } from './claude'
import { scriptedAnswer } from './scripted'
import type { ChatTurn, GuestInfo, MenuAnswer, MenuData } from './types'

/** Claude when a key is set, the scripted engine otherwise or whenever Claude fails. */
export async function answerMenuQuestion(input: {
  question: string
  history: ChatTurn[]
  menu: MenuData[]
  guest: GuestInfo
}): Promise<MenuAnswer> {
  if (isClaudeConfigured()) {
    try {
      const answer = await claudeAnswer(input.question, input.history, input.menu, input.guest)
      return { ...answer, source: 'claude' }
    } catch (error) {
      // Log the kind of failure only: never the key, never the guest's question.
      const kind =
        error instanceof Anthropic.APIError ? `API ${error.status ?? 'connection'}` : 'parse/other'
      console.warn(`[ai-menu] Claude unavailable (${kind}); using scripted answers.`)
    }
  }
  return { ...scriptedAnswer(input.question, input.menu, input.guest), source: 'scripted' }
}

export function aiMode(): 'claude' | 'scripted' {
  return isClaudeConfigured() ? 'claude' : 'scripted'
}
