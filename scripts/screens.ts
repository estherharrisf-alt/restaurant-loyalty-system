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

async function ask(page: Page, question: string) {
  const answers = page.getByText('Bistro AI', { exact: true })
  const before = await answers.count()
  await page.getByLabel('Ask about the menu').fill(question)
  await page.getByRole('button', { name: 'Send' }).click()
  await answers.nth(before).waitFor()
  await page.waitForLoadState('networkidle')
}

/** Mary's customer journey, in story order. Each device/theme run starts a fresh demo. */
const customerFlow: Shot[] = [
  {
    name: '02-welcome-join',
    device: 'phone',
    run: async (page) => {
      await page.goto('/')
      await page.getByRole('button', { name: /Customer/ }).click()
      await page.getByLabel('First name').waitFor()
    },
  },
  {
    name: '03-reward-card',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('button', { name: 'Unlock my gift' }).click()
      await page.getByText('YOUR UNIQUE CODE').waitFor()
    },
  },
  {
    name: '04-ai-menu-empty',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('link', { name: 'Ask the AI menu' }).click()
      await page.getByText('Try asking').waitFor()
    },
  },
  {
    name: '04-ai-menu-chat',
    device: 'phone',
    run: async (page) => {
      await ask(page, 'Is the chicken gluten-free?')
      await ask(page, 'Something spicy and vegetarian?')
    },
  },
  {
    name: '05-rate-private-feedback',
    device: 'phone',
    run: async (page) => {
      await page.goto('/me/rate', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: '2 stars' }).click()
      await page.getByText("Sorry it wasn't perfect").waitFor()
    },
  },
  {
    name: '05-rate-google',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('button', { name: '5 stars' }).click()
      await page.getByText('Glad you enjoyed it!').waitFor()
      await page.waitForLoadState('networkidle')
    },
  },
  {
    name: '05-review-placeholder',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('button', { name: 'Post a Google review' }).click()
      await page.getByText('SAMPLE PAGE').waitFor()
    },
  },
  {
    name: '06-texts-before',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('link', { name: 'See your texts' }).click()
      await page.getByText('Simulated texts').waitFor()
    },
  },
  {
    name: '06-texts-after-fast-forward',
    device: 'phone',
    fullPage: true,
    run: async (page) => {
      await page.getByRole('button', { name: 'Fast-forward 14 days' }).click()
      await page.getByText('+14 days').waitFor()
    },
  },
]

/** Screens captured at the end of each phase. */
export const SCREENS: Record<string, Shot[]> = {
  '0': [
    { name: '01-sign-in', device: 'phone', run: go('/') },
    { name: '01-sign-in-desktop', device: 'desktop', run: go('/') },
  ],
  '1': customerFlow,
}
