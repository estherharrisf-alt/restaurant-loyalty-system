import { describe, expect, it } from 'vitest'
import {
  CODE_ALPHABET,
  CODE_PATTERN,
  codePrefix,
  makeBirthdayCode,
  makeOfferCode,
  makeReferralCode,
  normalizeCode,
} from '@/lib/loyalty/codes'
import { seededRng } from '@/lib/seed/rng'

describe('offer codes', () => {
  it('match the MJ-7K24 shape and use only unambiguous characters', () => {
    const rng = seededRng(1)
    for (let i = 0; i < 2000; i++) {
      const code = makeOfferCode('Mary', rng)
      expect(code).toMatch(CODE_PATTERN)
      expect(code.startsWith('M')).toBe(true)
      for (const ch of code.replace('-', '')) expect(CODE_ALPHABET).toContain(ch)
      const body = code.slice(3)
      expect(body).toMatch(/[2-9]/)
      expect(body).toMatch(/[A-Z]/)
    }
  })

  it('are effectively unique', () => {
    const rng = seededRng(2)
    const codes = new Set(Array.from({ length: 5000 }, () => makeOfferCode('Mary', rng)))
    expect(codes.size).toBeGreaterThan(4990)
  })

  it('fall back to a random letter for names starting with I, O or no letter', () => {
    const rng = seededRng(3)
    for (const name of ['Isaac', 'Oretha', '123', 'Émile']) {
      const prefix = codePrefix(name, rng)
      expect(prefix).toMatch(/^[A-HJ-NP-Z]{2}$/)
    }
    expect(codePrefix('Émile', rng)[0]).toBe('E')
  })

  it('birthday codes keep the guest prefix', () => {
    expect(makeBirthdayCode('MJ-7K24', seededRng(4))).toMatch(/^MJ-B[A-Z0-9]{3}$/)
  })

  it('normalise what a waiter types', () => {
    expect(normalizeCode('mj 7k24')).toBe('MJ-7K24')
    expect(normalizeCode('MJ7K24')).toBe('MJ-7K24')
    expect(normalizeCode(' mj-7k24 ')).toBe('MJ-7K24')
  })

  it('referral slugs are URL safe', () => {
    expect(makeReferralCode('Mary Jane', seededRng(5))).toMatch(/^maryjane-[a-z0-9]{3}$/)
    expect(makeReferralCode('!!', seededRng(5))).toMatch(/^guest-/)
  })
})
