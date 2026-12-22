import { describe, expect, it } from 'vitest'
import answerBank from '@/lib/ai/answer-bank.json'
import { sanitizeAnswer } from '@/lib/ai/claude'
import { cardSubtitle, scriptedAnswer } from '@/lib/ai/scripted'
import { ALLERGY_NOTE, type GuestInfo } from '@/lib/ai/types'
import { MENU } from '@/lib/seed/menu'

const guest: GuestInfo = {
  firstName: 'Mary',
  freeStarter: true,
  freeStarterUsed: false,
  code: 'MJ-7K24',
}
const names = new Set(MENU.map((m) => m.name))
const ids = new Set(MENU.map((m) => m.id))
const ask = (q: string, g: GuestInfo = guest) => scriptedAnswer(q, MENU, g)
const boldNames = (text: string) => [...text.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])

const QUESTIONS = [
  'Is the chicken gluten-free?',
  'Something spicy and vegetarian?',
  "What's spicy?",
  'Is the burger gluten free?',
  'Do you have fish?',
  "What's in the palm butter?",
  'How much is the pizza?',
  'vegan desserts',
  'Is kanya safe with a peanut allergy?',
  'What can I get for free?',
  'What do you recommend?',
  'Anything under 10 dollars?',
  'cheapest main',
  'What is good for kids?',
  'Do you have Liberian food?',
  'What drinks do you have?',
  'Is the plantain spicy?',
  'dairy free starters',
  'hello',
  'thanks',
  'What time do you close?',
  'Tell me a joke',
  'Who won the football?',
  'Do you have sushi?',
  '',
  'chicken',
]

describe('scripted menu assistant: safety', () => {
  it.each(QUESTIONS)('only names real dishes and returns valid ids: %s', (q) => {
    const a = ask(q)
    for (const name of boldNames(a.text)) {
      if (name === guest.code) continue
      expect(names).toContain(name)
    }
    for (const id of a.itemIds) expect(ids).toContain(id)
    expect(a.text.length).toBeGreaterThan(0)
  })

  it('quotes only real prices', () => {
    const prices = new Set(MENU.map((m) => `$${m.priceCents / 100}`))
    for (const q of QUESTIONS) {
      for (const price of ask(q).text.match(/\$\d+(\.\d+)?/g) ?? []) {
        expect(prices).toContain(price)
      }
    }
  })

  it('always adds the allergy reminder to allergy questions', () => {
    for (const q of [
      'Is the burger gluten free?',
      'Is kanya safe with a peanut allergy?',
      'dairy free starters',
      'I have a fish allergy, what can I eat?',
    ]) {
      expect(ask(q).text).toContain(ALLERGY_NOTE)
    }
  })

  it('refuses topics that are not the menu', () => {
    for (const q of ['Tell me a joke', 'Who won the football?', 'What is the capital of France?']) {
      expect(ask(q).text).toMatch(/only help with Sinkor Bistro's menu/)
      expect(ask(q).itemIds).toEqual([])
    }
  })

  it('answer bank names only real dishes and ids', () => {
    for (const entry of answerBank) {
      for (const name of boldNames(entry.text)) expect(names).toContain(name)
      for (const id of entry.itemIds) expect(ids).toContain(id)
      expect(() => new RegExp(entry.match)).not.toThrow()
    }
  })
})

describe('scripted menu assistant: answers', () => {
  it('matches the mock-up for spicy and vegetarian', () => {
    const a = ask('Something spicy and vegetarian?')
    expect(a.text).toBe('Two good picks. Your free appetizer covers the plantain.')
    expect(a.itemIds).toEqual(['spicy-fried-plantain', 'pepper-bean-stew'])
  })

  it('answers the chicken gluten question from the answer bank', () => {
    const a = ask('Is the chicken gluten-free?')
    expect(a.text).toContain('**Grilled Chicken with Jollof** has no gluten')
    expect(a.itemIds).toEqual([])
  })

  it('knows which dishes contain an allergen', () => {
    expect(ask('Is the burger gluten free?').text).toContain(
      '**Bistro Beef Burger** contains gluten',
    )
    expect(ask('Is kanya safe with a peanut allergy?').text).toContain('**Kanya** contains peanut')
  })

  it('reads prices and categories from the menu', () => {
    expect(ask('How much is the pizza?').text).toBe(
      'The **Margherita Pizza** is $13. The **Pepper Chicken Pizza** is $15.',
    )
    expect(ask('vegan desserts').itemIds).toEqual(['kanya'])
    expect(ask('cheapest main').itemIds[0]).toBe('club-sandwich')
    expect(ask('What drinks do you have?').itemIds).toHaveLength(3)
    expect(ask('Anything under 10 dollars?').text).toMatch(/\$10 or less/)
  })

  it('handles the free appetizer for each guest state', () => {
    expect(ask('What can I get for free?').text).toContain('**MJ-7K24**')
    expect(
      ask('What can I get for free?', { ...guest, freeStarter: false, freeStarterUsed: true }).text,
    ).toMatch(/already enjoyed/)
    expect(ask('Something spicy and vegetarian?', { ...guest, freeStarter: false }).text).toBe(
      'Two good picks.',
    )
  })

  it('"not spicy" means mild', () => {
    const a = ask('Which mains are not spicy?')
    expect(a.itemIds.length).toBeGreaterThan(0)
    for (const id of a.itemIds) expect(MENU.find((m) => m.id === id)!.tags).not.toContain('spicy')
  })
})

describe('menu cards and Claude output guard', () => {
  it('builds the mock-up card subtitle', () => {
    expect(cardSubtitle(MENU.find((m) => m.id === 'spicy-fried-plantain')!)).toBe(
      'Starter · pepper sauce · vegetarian',
    )
    expect(cardSubtitle(MENU.find((m) => m.id === 'pepper-bean-stew')!)).toBe(
      'Main · scotch bonnet · vegetarian',
    )
  })

  it('unbolds names that are not on the menu', () => {
    expect(sanitizeAnswer('Try the **Kanya** or the **Lobster Thermidor**.', MENU)).toBe(
      'Try the **Kanya** or the Lobster Thermidor.',
    )
  })
})
