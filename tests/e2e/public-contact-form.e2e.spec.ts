import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { getEnv } from '../../src/lib/env'
import { createContactTestRun } from './helpers/contact-visitors'

// PUB-F06-S03 (Validate form fields), S04 (Submit valid message) and S12 (Submit without
// JavaScript). The records of a run carry the tag in their email, and the spec removes them and
// the counters of its visitors. Each test is a visitor with an address of its own.
const { tag, newVisitor, cleanup } = createContactTestRun('203.0')

const valid = (name: string) => ({
  name: `${tag} ${name}`,
  email: `${tag}-${name}@example.com`,
  message: `${tag} message of ${name}, long enough to pass.`,
})

// With only the email mode nothing is stored, so a valid message cannot be counted.
const storesMessages = getEnv().CONTACT_DELIVERY_MODE !== 'email'

const storedCount = async () => {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'contactSubmissions',
    where: { email: { like: tag } },
  })
  return totalDocs
}

async function openForm(page: Page) {
  await page.setExtraHTTPHeaders(newVisitor())
  await page.goto('/contact')
  return page.getByRole('form', { name: 'How can we help?' })
}

async function fillForm(page: Page, values: { name: string; email: string; message: string }) {
  await page.getByLabel('Name').fill(values.name)
  await page.getByLabel('Email').fill(values.email)
  await page.getByLabel('Message').fill(values.message)
}

test.afterAll(cleanup)

test.describe('visitor with JavaScript', () => {
  test('should show an error under each empty field and send nothing (S03 AC01, AC02, AC04, AC05)', async ({
    page,
  }) => {
    const before = await storedCount()
    const form = await openForm(page)

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Please enter your name.')).toBeVisible()
    await expect(form.getByText('Enter a valid email address.')).toBeVisible()
    await expect(form.getByText('Please enter a message.')).toBeVisible()
    await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(await storedCount()).toBe(before)
  })

  test('should show an email format error for user@ (S03 AC03)', async ({ page }) => {
    const form = await openForm(page)
    await fillForm(page, { ...valid('format'), email: 'user@' })

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Enter a valid email address.')).toBeVisible()
    await expect(form.getByText('Please enter your name.')).toHaveCount(0)
  })

  test('should refuse a message of 9 characters and keep what was typed (S03 AC06)', async ({
    page,
  }) => {
    const form = await openForm(page)
    await fillForm(page, { ...valid('short'), message: 'a'.repeat(9) })

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Please enter at least 10 characters.')).toBeVisible()
    await expect(page.getByLabel('Name')).toHaveValue(valid('short').name)
  })

  test('should send a valid message and show the success message (S04 AC01, AC05)', async ({
    page,
  }) => {
    test.skip(!storesMessages, 'The email mode does not store messages.')
    const before = await storedCount()
    const form = await openForm(page)
    await fillForm(page, valid('sent'))

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    await expect(page.getByLabel('Name')).toHaveValue('')
    await expect(page.getByLabel('Message')).toHaveValue('')
    expect(await storedCount()).toBe(before + 1)
  })

  test('should store the name, email and message of a valid submission (S04 AC03, AC04)', async ({
    page,
  }) => {
    test.skip(!storesMessages, 'The email mode does not store messages.')
    const data = valid('content')
    const form = await openForm(page)
    await fillForm(page, data)

    await form.getByRole('button', { name: 'Send' }).click()
    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()

    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'contactSubmissions',
      where: { email: { equals: data.email } },
    })
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject(data)
  })
})

test.describe('server rules (S03 AC07)', () => {
  test('should return a field error for each invalid field and store nothing', async ({
    request,
  }) => {
    const before = await storedCount()

    const response = await request.post('/api/contact', {
      headers: newVisitor(),
      data: { name: '', email: 'user@', message: 'short' },
    })

    expect(response.status()).toBe(400)
    expect(Object.keys((await response.json()).errors).sort()).toEqual(['email', 'message', 'name'])
    expect(await storedCount()).toBe(before)
  })
})

test.describe('visitor without JavaScript (S12)', () => {
  test.use({ javaScriptEnabled: false })

  test('should reject invalid data on the server and show the errors on the result page (S12 AC01, AC02, AC03)', async ({
    page,
  }) => {
    const before = await storedCount()
    const form = await openForm(page)
    await fillForm(page, { ...valid('nojs'), email: 'user@' })

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Enter a valid email address.')).toBeVisible()
    await expect(page.getByLabel('Name')).toHaveValue(valid('nojs').name)
    expect(await storedCount()).toBe(before)
  })

  test('should process a valid form on the server and show the result page (S12 AC03)', async ({
    page,
  }) => {
    test.skip(!storesMessages, 'The email mode does not store messages.')
    const before = await storedCount()
    const form = await openForm(page)
    await fillForm(page, valid('nojs-valid'))

    await form.getByRole('button', { name: 'Send' }).click()

    await expect(form.getByText('Thank you. Your message has been sent.')).toBeVisible()
    expect(await storedCount()).toBe(before + 1)
  })
})
