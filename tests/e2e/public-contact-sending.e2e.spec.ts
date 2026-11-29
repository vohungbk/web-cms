import { expect, test, type Page, type Route } from '@playwright/test'

import { getEnv } from '../../src/lib/env'
import { createContactTestRun } from './helpers/contact-visitors'

// PUB-F06-S05 (Prevent double submit) and S07 (Handle send failure). The form sends through a
// server action, a POST to the Contact page, so the specs slow it down or cut it to look at the
// form while it sends and when the connection fails. A failing provider or storage cannot be forced
// here, so the unit specs cover that part (S07 AC05). The records of a run carry the tag in their
// email, and the spec removes them and the counters of its visitors.
const { newVisitor, valid, storedCount, cleanup } = createContactTestRun('203.1')

// With only the email mode nothing is stored, so a sent message cannot be counted.
test.skip(getEnv().CONTACT_DELIVERY_MODE === 'email', 'The email mode does not store messages.')

const FAILURE = 'Sorry, we could not send your message. Please try again.'
const isSend = (route: Route) => route.request().method() === 'POST'

async function openForm(page: Page, name: string) {
  await page.setExtraHTTPHeaders(newVisitor())
  await page.goto('/contact')
  await page.getByLabel('Name').fill(valid(name).name)
  await page.getByLabel('Email').fill(valid(name).email)
  await page.getByLabel('Message').fill(valid(name).message)
  return page.getByRole('form', { name: 'How can we help?' })
}

// Holds every send for a while, and counts them.
async function slowSends(page: Page, delayMs: number) {
  const sends = { count: 0 }
  await page.route('**/contact', async (route) => {
    if (!isSend(route)) return route.continue()
    sends.count += 1
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    await route.continue()
  })
  return sends
}

test.afterAll(cleanup)

test.describe('while sending (S05)', () => {
  test('should disable Send and show a progress indicator until the result returns (AC01, AC04)', async ({
    page,
  }) => {
    const form = await openForm(page, 'sending')
    await slowSends(page, 1500)

    await form.getByRole('button', { name: 'Send' }).click()

    const sending = form.getByRole('button', { name: 'Sending...' })
    await expect(sending).toBeDisabled()
    await expect(sending.locator('span[aria-hidden="true"]')).toBeVisible()
    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    await expect(form.getByRole('button', { name: 'Send' })).toBeEnabled()
  })

  test('should process only one submission when Send is double-clicked (AC02)', async ({
    page,
  }) => {
    const before = await storedCount()
    const form = await openForm(page, 'double')
    const sends = await slowSends(page, 800)

    await form.getByRole('button', { name: 'Send' }).dblclick()

    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    expect(sends.count).toBe(1)
    expect(await storedCount()).toBe(before + 1)
  })

  test('should block another send while one is in progress (AC03)', async ({ page }) => {
    const before = await storedCount()
    const form = await openForm(page, 'blocked')
    const sends = await slowSends(page, 1500)

    await form.getByRole('button', { name: 'Send' }).click()
    await expect(form.getByRole('button', { name: 'Sending...' })).toBeDisabled()
    await form.evaluate((element) => (element as HTMLFormElement).requestSubmit())
    await page.getByLabel('Name').press('Enter')

    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    expect(sends.count).toBe(1)
    expect(await storedCount()).toBe(before + 1)
  })
})

test.describe('when the send fails (S07)', () => {
  test('should show an error, keep the values and send nothing when the connection fails (AC01, AC02, AC04, AC06)', async ({
    page,
  }) => {
    const before = await storedCount()
    const form = await openForm(page, 'offline')
    await page.route('**/contact', (route) =>
      isSend(route) ? route.abort('connectionfailed') : route.continue(),
    )

    await form.getByRole('button', { name: 'Send' }).click()

    const alert = form.getByRole('alert')
    await expect(alert).toHaveText(FAILURE)
    await expect(page.getByLabel('Name')).toHaveValue(valid('offline').name)
    await expect(page.getByLabel('Email')).toHaveValue(valid('offline').email)
    await expect(page.getByLabel('Message')).toHaveValue(valid('offline').message)
    await expect(alert).not.toContainText(/fetch|network|error:/i)
    expect(await storedCount()).toBe(before)
  })

  test('should send the same values when the visitor tries again (AC03)', async ({ page }) => {
    const before = await storedCount()
    const form = await openForm(page, 'retry')
    await page.route('**/contact', (route) =>
      isSend(route) ? route.abort('connectionfailed') : route.continue(),
    )
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(form.getByRole('alert')).toHaveText(FAILURE)

    await page.unroute('**/contact')
    await form.getByRole('button', { name: 'Try again' }).click()

    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    await expect(form.getByRole('alert')).toHaveCount(0)
    await expect(page.getByLabel('Name')).toHaveValue('')
    expect(await storedCount()).toBe(before + 1)
  })
})
