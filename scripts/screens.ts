import type { Page } from '@playwright/test'

export type Shot = {
  name: string
  device: 'phone' | 'desktop'
  fullPage?: boolean
  run: (page: Page) => Promise<void>
}

const go = (path: string) => async (page: Page) => {
  await page.goto(path, { waitUntil: 'networkidle' })
}

/** Screens captured at the end of each phase, in story order. */
export const SCREENS: Record<string, Shot[]> = {
  '0': [
    { name: '01-sign-in', device: 'phone', run: go('/') },
    { name: '01-sign-in-desktop', device: 'desktop', run: go('/') },
  ],
}
