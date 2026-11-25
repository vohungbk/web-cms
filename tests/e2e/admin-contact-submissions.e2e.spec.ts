import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { getEnv } from '../../src/lib/env'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// CMS-F09-S01 (List submissions), S02 (View submission detail), S03 (Delete submission) and S12
// (Submission states). Records are written with the Local API, as the contact endpoint does. Every
// record of this run has the tag in its name and email, and the spec removes them. Loading and a
// failing load are screens of Payload and the hidden screens of the email mode need another
// environment, so the unit specs cover those.
const tag = `e2e${randomBytes(3).toString('hex')}`
const LIST_URL = '/admin/collections/contactSubmissions'
const listUrl = (query = '') => `${LIST_URL}?limit=100&${query}`

const LONG_MESSAGE = `${tag} ${'long message '.repeat(20)}THE-END-OF-THE-MESSAGE`
const HTML_MESSAGE = `${tag} <script>window.hacked = true</script><b>not bold</b> and <img src=x onerror="window.hacked = true">`

let admin: TestAdmin

const records = {
  oldest: { createdAt: '2026-01-10T09:00:00.000Z', message: `${tag} the oldest message.` },
  middle: { createdAt: '2026-06-10T09:00:00.000Z', message: LONG_MESSAGE },
  newest: { createdAt: '2026-11-10T09:00:00.000Z', message: `${tag} the newest message.` },
  html: { createdAt: '2026-03-10T09:00:00.000Z', message: HTML_MESSAGE },
}
type Key = keyof typeof records
const ids = {} as Record<Key, number>

const nameOf = (key: Key) => `${tag} ${key}`
const emailOf = (key: Key) => `${tag}-${key}@example.com`

async function createRecord(key: Key) {
  const payload = await getPayload({ config })
  const doc = await payload.create({
    collection: 'contactSubmissions',
    data: { name: nameOf(key), email: emailOf(key), ...records[key] },
  })
  return Number(doc.id)
}

async function recordExists(id: number) {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'contactSubmissions',
    where: { id: { equals: id } },
  })
  return totalDocs > 0
}

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
}

test.beforeAll(async () => {
  admin = await createTestAdmin()
  for (const key of Object.keys(records) as Key[]) ids[key] = await createRecord(key)
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'contactSubmissions', where: { email: { like: tag } } }),
    admin?.remove(),
  ])
})

test.describe('signed-out access (S12 AC04)', () => {
  test('should send a signed-out visitor from the list to the Sign In screen', async ({ page }) => {
    await page.goto(LIST_URL)

    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should send a signed-out visitor from a submission to the Sign In screen', async ({
    page,
  }) => {
    await page.goto(`${LIST_URL}/${ids.newest}`)

    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

// The email mode keeps no record, so the screens are hidden and these specs do not apply (S12 AC05).
test.describe('signed-in administrator', () => {
  test.skip(getEnv().CONTACT_DELIVERY_MODE === 'email', 'The email mode hides the screens.')

  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should list the newest submission first (S01 AC01)', async ({ page }) => {
    await page.goto(listUrl(`search=${tag}`))

    const rows = await page.locator('table tbody tr').allInnerTexts()
    const position = (key: Key) => rows.findIndex((row) => row.includes(nameOf(key)))

    const order = (['newest', 'middle', 'html', 'oldest'] as const).map(position)
    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((first, second) => first - second))
  })

  test('should show the name, the email, the date and a preview of the message (S01 AC02)', async ({
    page,
  }) => {
    await page.goto(listUrl(`search=${tag}`))

    const headers = page.locator('table thead th')
    for (const label of ['Name', 'Email', 'Created At', 'Message']) {
      await expect(headers.filter({ hasText: label })).toBeVisible()
    }
    const row = page.locator('table tbody tr', { hasText: nameOf('newest') })
    await expect(row).toContainText(emailOf('newest'))
    await expect(row).toContainText('Nov 10, 2026')
    await expect(row).toContainText('the newest message.')
  })

  test('should cut a long message in the list to a preview (S01 AC02)', async ({ page }) => {
    await page.goto(listUrl(`search=${tag}`))

    const row = page.locator('table tbody tr', { hasText: nameOf('middle') })
    await expect(row).toContainText('…')
    await expect(row).not.toContainText('THE-END-OF-THE-MESSAGE')
  })

  test('should offer no way to create or edit a submission (S01 AC03)', async ({ page }) => {
    await page.goto(listUrl(`search=${tag}`))

    await expect(page.getByRole('link', { name: /Create new/i })).toHaveCount(0)
    const edit = await page.request.patch(`/api/contactSubmissions/${ids.newest}`, {
      data: { message: 'changed by an administrator' },
    })
    expect([401, 403]).toContain(edit.status())
  })

  test('should open a submission with its name, email, date and full message (S02 AC01, AC04)', async ({
    page,
  }) => {
    await page.goto(listUrl(`search=${tag}`))

    await page
      .locator('table tbody tr', { hasText: nameOf('middle') })
      .getByRole('link')
      .first()
      .click()

    await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${ids.middle}$`))
    await expect(page.locator('#field-name')).toHaveValue(nameOf('middle'))
    await expect(page.locator('#field-email')).toHaveValue(emailOf('middle'))
    await expect(page.locator('#field-message')).toHaveValue(LONG_MESSAGE)
    await expect(page.locator('#field-createdAt')).toBeVisible()
  })

  test('should show a message with HTML or script as plain text (S02 AC02)', async ({ page }) => {
    await page.goto(`${LIST_URL}/${ids.html}`)

    await expect(page.locator('#field-message')).toHaveValue(HTML_MESSAGE)
    expect(await page.evaluate(() => (window as { hacked?: boolean }).hacked)).toBeUndefined()
    await expect(page.locator('b', { hasText: 'not bold' })).toHaveCount(0)
  })

  test('should open a submission read-only, without Save (S02 AC05)', async ({ page }) => {
    await page.goto(`${LIST_URL}/${ids.newest}`)

    for (const field of ['name', 'email', 'message']) {
      await expect(page.locator(`#field-${field}`)).not.toBeEditable()
    }
    await expect(page.getByRole('button', { name: /^Save/ })).toHaveCount(0)
  })

  test('should go back to the list when the administrator clicks Back (S02 AC03)', async ({
    page,
  }) => {
    await page.goto(`${LIST_URL}/${ids.newest}`)

    await page.getByRole('link', { name: 'Back' }).click()

    await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?.*)?$`))
    await expect(page.getByRole('heading', { name: 'Contact submissions', level: 1 })).toBeVisible()
  })

  test('should delete a submission when the administrator confirms (S03 AC01)', async ({
    page,
  }) => {
    const id = await createRecord('oldest')
    await page.goto(`${LIST_URL}/${id}`)

    await openDeleteDialog(page)
    await expect(page.locator('#confirm-action')).toBeVisible()
    expect(await recordExists(id)).toBe(true)
    await page.locator('#confirm-action').click()

    await expect.poll(() => recordExists(id)).toBe(false)
  })

  test('should keep a submission when the administrator cancels (S03 AC02)', async ({ page }) => {
    await page.goto(`${LIST_URL}/${ids.oldest}`)

    await openDeleteDialog(page)
    await page.locator('#confirm-cancel').click()

    await expect(page.locator('#confirm-action')).toBeHidden()
    expect(await recordExists(ids.oldest)).toBe(true)
  })

  test('should show the empty state when no submission is listed (S12 AC01)', async ({ page }) => {
    await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

    await expect(page.getByText('No Contact submissions found')).toBeVisible()
  })
})
