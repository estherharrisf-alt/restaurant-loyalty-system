import answerBank from './answer-bank.json'
import { ALLERGY_NOTE, formatPrice, type GuestInfo, type MenuData } from './types'

/**
 * The menu assistant used when no Claude key is set (or Claude fails).
 * It recognises common question types and builds answers from the menu data only,
 * so it can never mention a dish, price or allergen that isn't on the menu.
 */

type Answer = { text: string; itemIds: string[] }
type Category = MenuData['category']
type Diet = 'vegan' | 'vegetarian' | 'spicy' | 'mild'

const CATEGORY_WORDS: Record<Category, RegExp> = {
  starter: /\b(starters?|appetizers?|appetisers?|small plates?|sides?|snacks?)\b/,
  main: /\b(mains?|main course|main dish|entrees?|dinner|lunch|meals?)\b/,
  dessert: /\b(desserts?|sweets?|pudding)\b/,
  drink: /\b(drinks?|beverages?|thirsty|to drink|alcohol|alcoholic)\b/,
}
const CATEGORY_NAMES: Record<Category, string> = {
  starter: 'starters',
  main: 'mains',
  dessert: 'desserts',
  drink: 'drinks',
}
const CATEGORY_LABEL: Record<Category, string> = {
  starter: 'Starter',
  main: 'Main',
  dessert: 'Dessert',
  drink: 'Drink',
}

// Gluten and dairy words always mean an allergy question; fish, nuts, egg and sesame only
// with an allergy word nearby ("Do you have fish?" is a dish question).
const ALWAYS_ALLERGEN: Record<string, RegExp> = {
  gluten: /\b(gluten|wheat|celiac|coeliac)\b/,
  dairy: /\b(dairy|lactose|milk)\b/,
}
const CONTEXT_ALLERGEN: Record<string, RegExp> = {
  peanut: /\b(peanuts?|nuts?)\b/,
  fish: /\b(fish|seafood|shellfish)\b/,
  egg: /\beggs?\b/,
  sesame: /\bsesame\b/,
  dairy: /\bcheese\b/,
}
const DIET_FREE = /\b(gluten|dairy|meat|nut|peanut|egg|lactose|sugar|alcohol|spice) free\b/
const ALLERGY_CONTEXT =
  /\b(allerg\w*|intoleran\w*|free|contains?|without|safe|avoid|cant eat|cannot eat|no)\b/

const DIET_WORDS: Record<Diet, RegExp> = {
  mild: /\b(mild|not spicy|no spice|non spicy|isnt spicy|less spicy|without spice|not hot)\b/,
  vegan: /\b(vegan|plant based|dairy free and meat free)\b/,
  vegetarian: /\b(vegetarian|veggie|no meat|meat free|meatless|without meat)\b/,
  spicy: /\b(spicy|spice|spiciest|hot|fiery|kick|chill?i|heat)\b/,
}
const DIET_LABEL: Record<Diet, string> = {
  vegan: 'vegan',
  vegetarian: 'vegetarian',
  spicy: 'spicy',
  mild: 'mild',
}

// Words in dish names that describe rather than identify a dish.
const NAME_STOPWORDS = new Set([
  'with',
  'and',
  'the',
  'of',
  'spicy',
  'fried',
  'grilled',
  'fresh',
  'homemade',
  'crispy',
  'bistro',
  'loaded',
  'garden',
  'club',
])
const DESC_STOPWORDS = new Set([
  'with',
  'and',
  'the',
  'served',
  'our',
  'house',
  'cooked',
  'tossed',
  'golden',
  'tender',
  'light',
  'local',
  'fresh',
  'classic',
  'rich',
  'slow',
  'thin',
  'moist',
  'sweet',
  'whole',
  'brewed',
  'pressed',
  'cold',
  'kick',
  'spicy',
  'liberian',
  'fiery',
])
const ALIASES: Record<string, string[]> = {
  'bistro-beef-burger': ['burger', 'hamburger', 'cheeseburger'],
  'club-beer': ['beer', 'lager'],
  'grilled-snapper': ['fish', 'snapper'],
  'club-sandwich': ['sandwich', 'club'],
  kanya: ['kanyah'],
  'ginger-beer': ['ginger'],
  'loaded-fries': ['fries', 'chips'],
  'crispy-chicken-wings': ['wing', 'wings'],
}

// A balanced set of house picks for "what do you recommend?".
const HOUSE_PICKS = ['spicy-fried-plantain', 'grilled-chicken-jollof', 'palm-butter-rice', 'kanya']

function singular(word: string): string {
  return word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9$ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Dishes named in the question; the best-matching ones win ("chicken pizza" -> the pizza). */
function findDishes(q: string, menu: MenuData[]): MenuData[] {
  const qWords = new Set(words(q).map(singular))
  const score = (item: MenuData, source: string[]) =>
    source.filter((w) => qWords.has(singular(w))).length

  const byName = menu.map((item) => {
    const nameWords = words(item.name).filter((w) => !NAME_STOPWORDS.has(w))
    return { item, score: score(item, [...nameWords, ...(ALIASES[item.id] ?? [])]) }
  })
  const best = Math.max(...byName.map((s) => s.score))
  if (best > 0) return byName.filter((s) => s.score === best).map((s) => s.item)

  // Fall back to ingredients in descriptions ("anything with avocado?").
  const byDesc = menu
    .map((item) => ({
      item,
      score: score(
        item,
        words(item.description).filter((w) => w.length >= 4 && !DESC_STOPWORDS.has(w)),
      ),
    }))
    .filter((s) => s.score > 0)
  return byDesc.map((s) => s.item)
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

function bold(item: MenuData) {
  return `**${item.name}**`
}

function shortName(item: MenuData) {
  return item.name.split(' ').at(-1)!.toLowerCase()
}

function freeNote(items: MenuData[], guest: GuestInfo): string {
  const starter = items.find((i) => i.category === 'starter')
  return starter && guest.freeStarter
    ? ` Your free appetizer covers the ${shortName(starter)}.`
    : ''
}

function countIntro(n: number): string {
  return n === 1 ? 'One good pick.' : n === 2 ? 'Two good picks.' : `Here are ${n} good picks.`
}

function hasDiet(item: MenuData, diet: Diet): boolean {
  return diet === 'mild' ? !item.tags.includes('spicy') : item.tags.includes(diet)
}

function describeAllergens(item: MenuData): string {
  return item.allergens.length > 0
    ? `It contains ${list(item.allergens)}.`
    : 'It has none of the common allergens on our list.'
}

export function scriptedAnswer(question: string, menu: MenuData[], guest: GuestInfo): Answer {
  const q = normalizeQuestion(question)
  if (!q) return help()

  for (const entry of answerBank) {
    if (new RegExp(entry.match).test(q)) {
      return {
        text: entry.text,
        itemIds: entry.itemIds.filter((id) => menu.some((m) => m.id === id)),
      }
    }
  }

  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(q) && q.split(' ').length <= 4) {
    const name = guest.firstName ? `, ${guest.firstName}` : ''
    return {
      text: `Hello${name}! Ask me anything about the menu: what's in a dish, what's spicy, prices or allergens.`,
      itemIds: [],
    }
  }

  const allergens = new Set<string>()
  for (const [allergen, re] of Object.entries(ALWAYS_ALLERGEN))
    if (re.test(q)) allergens.add(allergen)
  if (ALLERGY_CONTEXT.test(q) || /\ballerg/.test(q)) {
    for (const [allergen, re] of Object.entries(CONTEXT_ALLERGEN))
      if (re.test(q)) allergens.add(allergen)
  }
  const matchedDiets = (Object.keys(DIET_WORDS) as Diet[]).filter((d) => DIET_WORDS[d].test(q))
  // "not spicy" also contains "spicy": mild wins.
  const diets = matchedDiets.includes('mild')
    ? matchedDiets.filter((d) => d !== 'spicy')
    : matchedDiets
  const category = (Object.keys(CATEGORY_WORDS) as Category[]).find((c) =>
    CATEGORY_WORDS[c].test(q),
  )
  const priceAsked = /\b(how much|price|prices|cost|costs)\b/.test(q)
  const cheapest =
    /\b(cheap|cheapest|budget|affordable|least expensive|inexpensive|lowest price)\b/.test(q)
  const under = q.match(/\b(?:under|less than|below|max|maximum)\s*\$?\s*(\d+)/)
  const recommend =
    /\b(recommend|suggest|suggestion|best|should i|try|popular|favou?rite|special|signature)\b/.test(
      q,
    )
  const kids = /\b(kids?|children|child|toddlers?|baby)\b/.test(q)
  const freeAsked =
    /\b(gift|reward|voucher|coupon|my code|promo)\b/.test(q) ||
    (/\bfree\b/.test(q) && allergens.size === 0 && !DIET_FREE.test(q))
  // In allergy questions, the allergen itself ("fish allergy") doesn't name a dish.
  const dishQuery =
    allergens.size > 0
      ? [...Object.values(ALWAYS_ALLERGEN), ...Object.values(CONTEXT_ALLERGEN)].reduce(
          (text, re) => text.replace(new RegExp(re.source, 'g'), ' '),
          q,
        )
      : q
  const dishes = findDishes(dishQuery, menu)
  // "chicken starters": narrow named dishes to the category when that leaves any.
  const inCategory = category ? dishes.filter((d) => d.category === category) : []
  const namedDishes = inCategory.length > 0 ? inCategory : dishes

  // 1. Allergy questions always end with the reminder to check with the server.
  if (allergens.size > 0) {
    const asked = [...allergens]
    if (namedDishes.length > 0 && namedDishes.length <= 4) {
      const lines = namedDishes.map((d) => {
        const has = asked.filter((a) => d.allergens.includes(a))
        return has.length > 0
          ? `The ${bold(d)} contains ${list(has)}.`
          : `The ${bold(d)} has no ${list(asked)} in its recipe.`
      })
      return { text: `${lines.join(' ')} ${ALLERGY_NOTE}`, itemIds: namedDishes.map((d) => d.id) }
    }
    const pool = filterPool(menu, category, diets).filter(
      (d) => !asked.some((a) => d.allergens.includes(a)),
    )
    if (pool.length === 0) {
      return {
        text: `Sorry, I can't find anything without ${list(asked)} there. ${ALLERGY_NOTE}`,
        itemIds: [],
      }
    }
    const shown = pool.slice(0, 6)
    return {
      text: `These have no ${list(asked)} in their recipes.${freeNote(shown, guest)} ${ALLERGY_NOTE}`,
      itemIds: shown.map((d) => d.id),
    }
  }

  // 2. The free appetizer.
  if (freeAsked) {
    const starters = menu.filter((m) => m.category === 'starter')
    if (guest.freeStarter) {
      const code = guest.code ? ` Show code **${guest.code}** to your waiter.` : ''
      return {
        text: `Your free appetizer covers any starter, one per guest.${code}`,
        itemIds: starters.map((s) => s.id),
      }
    }
    return {
      text: guest.freeStarterUsed
        ? "You've already enjoyed your free appetizer. Watch your texts for your birthday treat."
        : 'Join the guest list from the QR code on your table to get a free appetizer.',
      itemIds: [],
    }
  }

  // 3. Questions about specific dishes.
  if (namedDishes.length > 0 && namedDishes.length <= 4 && !cheapest && !under && !kids) {
    if (diets.length > 0) {
      const lines = namedDishes.map((d) => {
        const yes = diets.filter((diet) => hasDiet(d, diet))
        const no = diets.filter((diet) => !hasDiet(d, diet))
        const parts = [
          yes.length ? `is ${list(yes.map((x) => DIET_LABEL[x]))}` : '',
          no.length ? `isn't ${list(no.map((x) => DIET_LABEL[x]))}` : '',
        ].filter(Boolean)
        return `The ${bold(d)} ${parts.join(' but ')}.`
      })
      return { text: lines.join(' '), itemIds: namedDishes.map((d) => d.id) }
    }
    if (priceAsked) {
      const lines = namedDishes.map((d) => `The ${bold(d)} is ${formatPrice(d.priceCents)}.`)
      return {
        text: lines.join(' ') + freeNote(namedDishes, guest),
        itemIds: namedDishes.map((d) => d.id),
      }
    }
    if (namedDishes.length === 1) {
      const d = namedDishes[0]
      return {
        text: `${bold(d)}, ${formatPrice(d.priceCents)}: ${d.description} ${describeAllergens(d)}${freeNote([d], guest)}`,
        itemIds: [d.id],
      }
    }
    return {
      text:
        namedDishes
          .map((d) => `${bold(d)} (${formatPrice(d.priceCents)}): ${d.description}`)
          .join(' ') + freeNote(namedDishes, guest),
      itemIds: namedDishes.map((d) => d.id),
    }
  }

  // 4. Filters: diet, category, price, kids.
  if (diets.length > 0 || category || cheapest || under || kids) {
    let pool = filterPool(menu, category, kids ? [...diets, 'mild'] : diets)
    if (under) pool = pool.filter((d) => d.priceCents <= Number(under[1]) * 100)
    if (cheapest || under) pool = [...pool].sort((a, b) => a.priceCents - b.priceCents)
    if (pool.length === 0)
      return {
        text: 'Sorry, nothing on our menu matches that. Try asking about another dish.',
        itemIds: [],
      }

    const listingCategory = category && diets.length === 0 && !cheapest && !under && !kids
    const shown = pool.slice(0, cheapest ? 3 : listingCategory ? pool.length : 6)
    const noun = category ? CATEGORY_NAMES[category] : 'dishes'
    let intro: string
    if (cheapest) intro = `Our most affordable ${noun}.`
    else if (under) intro = `These come in at $${under[1]} or less.`
    else if (kids) intro = "These aren't spicy, which suits most kids."
    else if (listingCategory) intro = `Here are our ${noun}.`
    else if (shown.length <= 2) intro = countIntro(shown.length)
    else intro = `Here are ${shown.length} ${list(diets.map((d) => DIET_LABEL[d]))} ${noun}.`
    return { text: intro + freeNote(shown, guest), itemIds: shown.map((d) => d.id) }
  }

  // 5. Recommendations.
  if (recommend) {
    const picks = HOUSE_PICKS.map((id) => menu.find((m) => m.id === id)).filter(
      (m) => m !== undefined,
    )
    return {
      text: `A few house picks: a starter, two mains and a Liberian sweet to finish.${freeNote(picks, guest)}`,
      itemIds: picks.map((p) => p.id),
    }
  }

  if (namedDishes.length > 4) {
    const shown = namedDishes.slice(0, 6)
    return {
      text: `Here's what we have.${freeNote(shown, guest)}`,
      itemIds: shown.map((d) => d.id),
    }
  }

  return help()
}

/** Main menu items for a filter; drinks only when asked for, since every drink is "vegan". */
function filterPool(menu: MenuData[], category: Category | undefined, diets: Diet[]): MenuData[] {
  return menu.filter(
    (item) =>
      (category ? item.category === category : item.category !== 'drink') &&
      diets.every((diet) => hasDiet(item, diet)),
  )
}

function help(): Answer {
  return {
    text: 'I can only help with Sinkor Bistro\'s menu. Try asking "What\'s spicy?", "Is the burger gluten-free?" or "What do you recommend?"',
    itemIds: [],
  }
}

/** "Starter · pepper sauce · vegetarian", the subtitle on menu cards. */
export function cardSubtitle(item: MenuData): string {
  const diet =
    ['vegetarian', 'vegan'].find((t) => item.tags.includes(t)) ??
    item.tags.find((t) => t !== 'spicy') ??
    ''
  return [CATEGORY_LABEL[item.category], item.highlight, diet].filter(Boolean).join(' · ')
}
