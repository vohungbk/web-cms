import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// CMS-F10-S06 (Handle preview edge cases).
let admin: TestAdmin
// Unique per run, so the specs never clash with real content. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'pages', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createPage(slug: string, layout: object[] = [{ blockType: 'hero', heading: slug }]) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'draft', layout: layout as never },
  })
}

async function clickPreview(page: Page) {
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.locator('#preview-button').click(),
  ])
  await popup.waitForLoadState()
  return popup
}

test.describe('Session and content edge cases (CMS-F10-S06)', () => {
  test('should send the administrator to Sign In when the session ends, then let them reopen the preview (AC01, AC05)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-session`)
    await signIn(page)
    await page.goto(`/admin/collections/pages/${doc.id}`)
    const preview = await clickPreview(page)
    await expect(preview).toHaveURL(new RegExp(`/${tag}-session$`))

    await preview.context().clearCookies({ name: 'payload-token' })
    await preview.goto('/')
    await expect(preview).toHaveURL(/\/admin\/login/)
    await preview.getByLabel('Email').fill(admin.email)
    await preview.getByLabel('Password').fill(admin.password)
    await preview.getByRole('button', { name: 'Login' }).click()
    await expect(preview).toHaveURL(/\/admin\/?$/)

    await preview.goto(`/api/preview?collection=pages&id=${doc.id}`)

    await expect(preview).toHaveURL(new RegExp(`/${tag}-session$`))
    await expect(preview.getByTestId('preview-banner')).toBeVisible()
  })

  test('should show a not-found page when the item is deleted while previewing (AC02)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-deleted`)
    await signIn(page)
    await page.goto(`/api/preview?collection=pages&id=${doc.id}`)
    await expect(page).toHaveURL(new RegExp(`/${tag}-deleted$`))
    const payload = await getPayload({ config })
    await payload.delete({ collection: 'pages', id: doc.id })

    const reloaded = await page.reload()
    const opened = await page.goto(`/api/preview?collection=pages&id=${doc.id}`)

    expect(reloaded?.status()).toBe(404)
    expect(opened?.status()).toBe(404)
    expect(await page.content()).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)/)
  })

  test('should show an empty page shell when the previewed item has no blocks (AC06)', async ({
    page,
  }) => {
    const slug = `${tag}-empty`
    const doc = await createPage(slug, [])
    await signIn(page)

    await page.goto(`/api/preview?collection=pages&id=${doc.id}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} ${slug}` })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByTestId('preview-banner')).toBeVisible()
  })
})

test.describe('Unsaved edits (CMS-F10-S06-AC03)', () => {
  test('should show the last saved draft and tell the administrator to save first', async ({
    page,
  }) => {
    const slug = `${tag}-unsaved`
    const doc = await createPage(slug)
    await signIn(page)
    await page.goto(`/admin/collections/pages/${doc.id}`)
    await page.locator('#field-title').fill(`${tag} edited but not saved`)

    const preview = await clickPreview(page)

    await expect(page.locator('[data-sonner-toast]').first()).toContainText(
      'Save your changes first',
    )
    await expect(preview.getByRole('heading', { level: 1, name: `${tag} ${slug}` })).toBeVisible()
    await expect(preview.getByText('edited but not saved')).toHaveCount(0)
  })
})
