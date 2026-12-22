import type { Page } from '@playwright/test'

export type Shot = {
  name: string
  device: 'phone' | 'tablet' | 'laptop' | 'desktop'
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

async function joinAsMaryAndRate(page: Page) {
  await page.goto('/t/4?demo=mary', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Unlock my gift' }).click()
  await page.getByText('YOUR UNIQUE CODE').waitFor()
  await page.goto('/me/rate', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '5 stars' }).click()
  await page.getByText('Glad you enjoyed it!').waitFor()
  await page.waitForLoadState('networkidle')
}

const ownerSignIn = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Owner/ }).click()
  await page.waitForURL(/\/owner$/)
}

/** Owner and waiter screens with Mary in the story. */
const ownerAndWaiter: Shot[] = [
  { name: '_owner-sign-in', device: 'desktop', run: ownerSignIn },
  { name: '_mary-joins', device: 'desktop', run: joinAsMaryAndRate },
  { name: '08-dashboard', device: 'desktop', run: go('/owner') },
  {
    name: '08-dashboard-after-fast-forward',
    device: 'desktop',
    run: async (page) => {
      await page.getByRole('button', { name: 'Fast-forward 14 days' }).click()
      await page.getByText('(+14 days)').waitFor()
      await page.waitForLoadState('networkidle')
    },
  },
  { name: '09-customers', device: 'desktop', run: go('/owner/customers') },
  {
    name: '09-customer-detail',
    device: 'desktop',
    run: async (page) => {
      await page.locator('main').getByRole('link', { name: 'Mary', exact: true }).click()
      await page.getByRole('heading', { name: 'Mary', level: 1 }).waitFor()
      await page.waitForLoadState('networkidle')
    },
  },
  { name: '10-offers-and-texts', device: 'desktop', run: go('/owner/offers') },
  { name: '11-reviews', device: 'desktop', run: go('/owner/reviews') },
  { name: '12-menu-for-ai', device: 'desktop', run: go('/owner/menu') },
  { name: '_tablet-owner', device: 'tablet', run: ownerSignIn },
  { name: '_tablet-mary', device: 'tablet', run: joinAsMaryAndRate },
  { name: '08-dashboard-tablet', device: 'tablet', run: go('/owner') },
  { name: '_phone-mary', device: 'phone', run: joinAsMaryAndRate },
  {
    name: '07-redeem-valid',
    device: 'phone',
    run: async (page) => {
      await page.goto('/me/texts', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: /returns: redeem the code/ }).click()
      await page.getByText('Valid code').waitFor()
    },
  },
  {
    name: '07-redeem-done',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('button', { name: 'Mark as redeemed' }).click()
      await page.getByText(/Visit 2 recorded/).waitFor()
    },
  },
  {
    name: '07-redeem-not-found',
    device: 'phone',
    run: async (page) => {
      await page.getByRole('button', { name: 'Check another code' }).click()
      await page.getByLabel("Customer's code").fill('ZZ-9999')
      await page.getByRole('button', { name: 'Check', exact: true }).click()
      await page.getByText('Not found').waitFor()
    },
  },
  {
    name: '06-reward-redeemed',
    device: 'phone',
    run: go('/me'),
  },
]

const frames = (page: Page) => ({
  phone: page.frameLocator('iframe[title^="Mary"]'),
  dash: page.frameLocator('iframe[title="Owner dashboard"]'),
})

/** Presenter mode on a 1280 px laptop, plus the phase 3 extras. */
const presenterAndPolish: Shot[] = [
  {
    name: '13-presenter-start',
    device: 'laptop',
    run: async (page) => {
      await page.goto('/')
      await page.getByRole('button', { name: /presenter mode/ }).click()
      await page.waitForURL(/presenter/)
      await frames(page).phone.getByLabel('First name').waitFor()
      await frames(page).dash.getByText('Sample data for Sinkor Bistro').waitFor()
    },
  },
  {
    name: '13-presenter-joined',
    device: 'laptop',
    run: async (page) => {
      const { phone, dash } = frames(page)
      await phone.getByRole('button', { name: 'Unlock my gift' }).click()
      await phone.getByText('YOUR UNIQUE CODE').waitFor()
      await dash.getByText('Mary joined from table 4').waitFor({ timeout: 10_000 })
    },
  },
  {
    name: '13-presenter-texts-arrived',
    device: 'laptop',
    run: async (page) => {
      const { phone, dash } = frames(page)
      await phone.getByRole('link', { name: /Rate your visit/ }).click()
      await phone.getByRole('button', { name: '5 stars' }).click()
      await phone.getByRole('button', { name: 'Post a Google review' }).click()
      await phone.getByRole('link', { name: 'See your texts' }).click()
      await phone.getByText('Simulated texts').waitFor()
      await dash.getByRole('button', { name: 'Fast-forward 14 days' }).click()
      await phone.getByText(/Happy birthday month/).waitFor({ timeout: 10_000 })
    },
  },
  {
    name: '13-presenter-redeemed',
    device: 'laptop',
    run: async (page) => {
      const { phone, dash } = frames(page)
      await phone.getByRole('button', { name: /Mary returns/ }).click()
      await phone.getByRole('button', { name: 'Mark as redeemed' }).click()
      await phone.getByText(/Visit 2 recorded/).waitFor()
      await dash.locator('tbody tr').first().getByText('Redeemed').waitFor({ timeout: 10_000 })
    },
  },
  {
    name: '13-presenter-own-phone-qr',
    device: 'laptop',
    run: async (page) => {
      await page.getByText('Try it on your own phone').click()
    },
  },
  {
    name: '14-qr-cards',
    device: 'desktop',
    run: async (page) => {
      await page.goto('/')
      await page.getByRole('button', { name: /Owner/ }).click()
      await page.waitForURL(/\/owner$/)
      await page.goto('/qr', { waitUntil: 'networkidle' })
    },
  },
  { name: '_phone-mary', device: 'phone', run: joinAsMaryAndRate },
  { name: '16-bring-a-friend', device: 'phone', run: go('/me/refer') },
  { name: '15-not-found', device: 'phone', run: go('/no-such-page') },
]

/** Screens captured at the end of each phase. */
export const SCREENS: Record<string, Shot[]> = {
  '0': [
    { name: '01-sign-in', device: 'phone', run: go('/') },
    { name: '01-sign-in-desktop', device: 'desktop', run: go('/') },
  ],
  '1': customerFlow,
  '2': ownerAndWaiter,
  '3': presenterAndPolish,
}
