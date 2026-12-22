import { expect, test, type Page } from '@playwright/test'

/**
 * Mary's full story, as pitched: scan and join, ask the AI menu, rate the visit, watch the
 * owner dashboard, fast-forward time, receive texts, return and redeem, then bring a friend.
 * Phone and dashboard share one browser (one demo session), like the presenter view.
 */
test("Mary's story from scan to return visit", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const phone = await context.newPage()

  // 1. Scan and join
  await phone.goto('/')
  await phone.getByRole('button', { name: /Customer/ }).click()
  await expect(phone.getByLabel('First name')).toHaveValue('Mary')
  await phone.getByRole('button', { name: 'Unlock my gift' }).click()
  await expect(phone.getByRole('heading', { name: /Welcome, Mary/ })).toBeVisible()
  const code = (
    await phone
      .getByText(/^[A-Z]{2}-[A-Z0-9]{4}$/)
      .first()
      .innerText()
  ).trim()
  await expect(phone.getByText('14', { exact: true })).toBeVisible()

  // 2. Ask the AI menu (scripted answers when no API key is set)
  await phone.getByRole('link', { name: 'Ask the AI menu' }).click()
  await phone.getByLabel('Ask about the menu').fill('Something spicy and vegetarian?')
  await phone.getByRole('button', { name: 'Send' }).click()
  await expect(phone.getByText('Spicy Fried Plantain')).toBeVisible()
  await expect(phone.getByText('Pepper Bean Stew')).toBeVisible()

  // 3. Rate: the low path, then 5 stars and the Google path
  await phone.getByRole('link', { name: 'Back to your reward' }).click()
  await phone.getByRole('link', { name: /Rate your visit/ }).click()
  await phone.getByRole('button', { name: '2 stars' }).click()
  await expect(phone.getByText("Sorry it wasn't perfect")).toBeVisible()
  await phone.getByRole('button', { name: '5 stars' }).click()
  await phone.getByRole('button', { name: 'Post a Google review' }).click()
  await expect(phone.getByText('SAMPLE PAGE')).toBeVisible()
  await phone.getByRole('link', { name: 'See your texts' }).click()
  await expect(phone.getByText('Simulated texts')).toBeVisible()

  // 4. The owner sees Mary appear
  const dashboard = await context.newPage()
  await dashboard.setViewportSize({ width: 1440, height: 900 })
  await dashboard.goto('/')
  await dashboard.getByRole('button', { name: /Owner/ }).click()
  await expect(dashboard.getByText('Mary joined from table 4 a moment ago')).toBeVisible()
  await expect(dashboard.getByRole('heading', { name: 'Texts for Mary' })).toBeVisible()
  const redeemedBefore = Number(await tile(dashboard, 'Offers redeemed'))

  // 5. Fast-forward: texts land on Mary's phone
  await dashboard.getByRole('button', { name: 'Fast-forward 14 days' }).click()
  await expect(dashboard.getByText('(+14 days)')).toBeVisible()
  await phone.bringToFront()
  await expect(phone.getByText(/expires in 4 days/)).toBeVisible({ timeout: 10_000 })
  await expect(phone.getByText(/Happy birthday month, Mary/)).toBeVisible()
  await expect(phone.getByText(/we still owe you that free appetizer/)).toBeVisible()

  // 6. Mary returns and the waiter redeems her code
  await phone.getByRole('button', { name: /Mary returns/ }).click()
  await expect(phone.getByLabel("Customer's code")).toHaveValue(code)
  await expect(phone.getByText('Valid code')).toBeVisible()
  await phone.getByRole('button', { name: 'Mark as redeemed' }).click()
  await expect(phone.getByText(/Visit 2 recorded for Mary/)).toBeVisible()

  // 7. The dashboard updates live
  await dashboard.bringToFront()
  await expect
    .poll(async () => Number(await tile(dashboard, 'Offers redeemed')), { timeout: 10_000 })
    .toBe(redeemedBefore + 1)
  await expect(dashboard.locator('main tbody tr').first()).toContainText('Redeemed')

  // 8. Mary brings a friend: the friend joins Mary's demo from another device
  await phone.goto('/me/refer')
  const link = (await phone.getByText(/\/r\/mary-/).innerText()).trim()
  const friendDevice = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const friend = await friendDevice.newPage()
  await friend.goto(new URL(link).pathname)
  await expect(friend.getByText('MARY INVITED YOU')).toBeVisible()
  await friend.getByLabel('First name').fill('Kollie')
  await friend.getByLabel('Phone number').fill('+231 88 555 0101')
  await friend.getByLabel(/Birthday month/).selectOption('6')
  await friend.getByRole('button', { name: 'Unlock my gift' }).click()
  await expect(friend.getByRole('heading', { name: /Welcome, Kollie/ })).toBeVisible()
  await phone.goto('/me')
  await expect(phone.getByText('For bringing a friend', { exact: false })).toBeVisible()
  await dashboard.bringToFront()
  await expect(dashboard.locator('main tbody').getByText('Kollie')).toBeVisible({ timeout: 10_000 })

  await friendDevice.close()
  await context.close()
})

async function tile(page: Page, label: string) {
  const card = page
    .locator('main div')
    .filter({ has: page.getByText(label, { exact: true }) })
    .last()
  return card.locator('.font-display').first().innerText()
}
