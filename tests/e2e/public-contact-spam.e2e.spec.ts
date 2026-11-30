import { expect, test, type Page } from '@playwright/test'

import { getEnv } from '../../src/lib/env'
import { createContactTestRun } from './helpers/contact-visitors'

// PUB-F06-S08 (honeypot), S09 (rate limit) and S11 (server secrets) on the Contact page. The
// records of a run carry the tag in their email, and the spec removes them and the counters of its
// visitors.
const { newVisitor, valid, storedCount, cleanup } = createContactTestRun('203.2')

const FAILURE = 'Sorry, we could not send your message. Please try again.'
const LIMITED = 'Too many messages. Please try again later.'
const SUCCESS = 'Thank you. Your message has been sent.'
const stores = getEnv().CONTACT_DELIVERY_MODE !== 'email'

async function openForm(page: Page, name: string) {
  await page.setExtraHTTPHeaders(newVisitor())
  await page.goto('/contact')
  await page.getByLabel('Name').fill(valid(name).name)
  await page.getByLabel('Email').fill(valid(name).email)
  await page.getByLabel('Message').fill(valid(name).message)
  return page.getByRole('form', { name: 'How can we help?' })
}

test.afterAll(cleanup)

test.describe('honeypot (S08)', () => {
  test('should not show the honeypot field to people (AC01)', async ({ page }) => {
    await page.goto('/contact')

    await expect(page.locator('input[name="website"]')).toBeHidden()
    expect(await page.locator('input[name="website"]').boundingBox()).toMatchObject({
      width: 0,
      height: 0,
    })
  })

  test('should not reach the honeypot field with the keyboard (AC02)', async ({ page }) => {
    await page.goto('/contact')
    await page.getByLabel('Name').focus()

    for (let step = 0; step < 8; step++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => document.activeElement?.getAttribute('name'))).not.toBe(
        'website',
      )
    }
  })

  test('should reject a filled honeypot with the usual error and store nothing (AC03, AC04)', async ({
    page,
  }) => {
    const form = await openForm(page, 'bot')
    await page.locator('input[name="website"]').evaluate((input: HTMLInputElement) => {
      input.value = 'https://spam.example'
    })

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByRole('alert')).toHaveText(FAILURE)
    if (stores) expect(await storedCount()).toBe(0)
  })

  test('should accept a valid form when the honeypot is empty (AC05)', async ({ page }) => {
    const form = await openForm(page, 'person')

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText(SUCCESS)).toBeVisible()
  })
})

test.describe('rate limit (S09)', () => {
  test('should accept 5 submissions and refuse the 6th with a try-again-later message (AC01 to AC04)', async ({
    page,
  }) => {
    test.slow()
    const form = await openForm(page, 'limit')

    for (let count = 1; count <= 5; count++) {
      await form.getByRole('button', { name: /^(Send|Try again)$/ }).click()
      await expect(form.getByText(SUCCESS)).toBeVisible()
      await page.getByLabel('Name').fill(valid('limit').name)
      await page.getByLabel('Email').fill(valid('limit').email)
      await page.getByLabel('Message').fill(valid('limit').message)
    }
    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByRole('alert')).toHaveText(LIMITED)
    if (stores) expect(await storedCount()).toBeGreaterThanOrEqual(5)
  })
})

test.describe('server secrets (S11)', () => {
  test('should not put any key or credential in the page or its scripts (AC01)', async ({
    page,
  }) => {
    const bodies: string[] = []
    page.on('response', async (response) => {
      const type = response.headers()['content-type'] ?? ''
      if (/javascript|html/.test(type)) bodies.push(await response.text().catch(() => ''))
    })
    await page.goto('/contact', { waitUntil: 'networkidle' })

    const env = getEnv()
    const secrets = [env.PAYLOAD_SECRET, env.RESEND_API_KEY].filter(
      (value): value is string => !!value && value.length >= 8,
    )
    const all = bodies.join('\n')
    expect(all.length).toBeGreaterThan(0)
    for (const secret of secrets) expect(all.includes(secret)).toBe(false)
  })

  test('should show only the fixed text when the send fails (AC03)', async ({ page }) => {
    const form = await openForm(page, 'secret-failure')
    await page.route('**/contact', (route) =>
      route.request().method() === 'POST' ? route.abort('failed') : route.continue(),
    )

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByRole('alert')).toHaveText(FAILURE)
  })
})
