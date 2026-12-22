// Offer codes: two letters, a dash, four characters, e.g. MJ-7K24.
// The alphabet leaves out I, O, 0 and 1 so codes read aloud without mistakes.

export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'

export type Rng = () => number

function pick(chars: string, rng: Rng): string {
  return chars[Math.floor(rng() * chars.length)]
}

/** First letter of the name (A-Z only) plus a random letter: "Mary" -> "M?" */
export function codePrefix(firstName: string, rng: Rng): string {
  const initial = firstName
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .charAt(0)
  // I and O are left out of codes, so those names get a random first letter.
  return (LETTERS.includes(initial) && initial ? initial : pick(LETTERS, rng)) + pick(LETTERS, rng)
}

/** Welcome and referral codes: MJ-7K24. Always holds at least one digit and one letter. */
export function makeOfferCode(firstName: string, rng: Rng = Math.random): string {
  const body = Array.from({ length: 4 }, () => pick(CODE_ALPHABET, rng))
  const digitAt = Math.floor(rng() * 4)
  const letterAt = (digitAt + 1 + Math.floor(rng() * 3)) % 4
  body[digitAt] = pick(DIGITS, rng)
  body[letterAt] = pick(LETTERS, rng)
  return `${codePrefix(firstName, rng)}-${body.join('')}`
}

/** Birthday codes keep the guest's prefix and start with B: MJ-B7KR. */
export function makeBirthdayCode(welcomeCode: string, rng: Rng = Math.random): string {
  const prefix = welcomeCode.slice(0, 2)
  return `${prefix}-B${Array.from({ length: 3 }, () => pick(CODE_ALPHABET, rng)).join('')}`
}

/** Accepts what a waiter might type ("mj 7k24", "MJ7K24") and returns "MJ-7K24". */
export function normalizeCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return raw.length > 2 ? `${raw.slice(0, 2)}-${raw.slice(2)}` : raw
}

export const CODE_PATTERN = /^[A-Z0-9]{2}-[A-Z0-9]{4}$/

const REFERRAL_TAIL = 8
export const REFERRAL_PATTERN = /^[a-z]+-[a-z0-9]{8}$/

/** Referral slug for share links: "mary-7k2m9qxp" */
export function makeReferralCode(firstName: string, rng: Rng = Math.random): string {
  const name =
    firstName
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .slice(0, 12) || 'guest'
  // 8 random characters (~10^12 options): the link joins the referrer's demo, so it must
  // not be guessable.
  const tail = Array.from({ length: REFERRAL_TAIL }, () => pick(CODE_ALPHABET, rng))
    .join('')
    .toLowerCase()
  return `${name}-${tail}`
}
