import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'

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

async function createPublished(slug: string, title = `${tag} ${slug}`) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'pages', data: { title, slug, _status: 'published' } })
}

async function statusOf(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]?._status
}

// Unpublish sits in the "..." menu of the editor and asks for a confirmation.
async function openUnpublishDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-unpublish').click()
}

async function unpublish(page: Page) {
  await openUnpublishDialog(page)
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
}

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should set the page to Draft when the administrator unpublishes it (CMS-F02-S06-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-unpublish`
    const doc = await createPublished(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await unpublish(page)

    await expect.poll(() => statusOf(slug)).toBe('draft')
    await expect(page.locator('.status__value')).toHaveText('Draft')
  })

  test('should unpublish a page that has unpublished changes (CMS-F02-S06-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-changed`
    const doc = await createPublished(slug)
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'pages',
      id: doc.id,
      draft: true,
      data: { title: `${tag} Draft change`, _status: 'draft' },
    })
    await page.goto(`${LIST_URL}/${doc.id}`)

    await unpublish(page)

    await expect.poll(() => statusOf(slug)).toBe('draft')
  })

  test('should keep the page published when the administrator cancels (CMS-F02-S06-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-cancel`
    const doc = await createPublished(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openUnpublishDialog(page)
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()

    await expect(page.getByRole('button', { name: 'Confirm', exact: true })).toBeHidden()
    expect(await statusOf(slug)).toBe('published')
  })

  test('should publish the page again after it was unpublished (CMS-F02-S06-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-again`
    const doc = await createPublished(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)
    await unpublish(page)
    await expect.poll(() => statusOf(slug)).toBe('draft')

    await page.getByRole('button', { name: 'Publish changes' }).click()

    await expect.poll(() => statusOf(slug)).toBe('published')
  })

  test('should hide the page from visitors and the sitemap but keep other pages (CMS-F02-S06-AC02, AC03)', async ({
    page,
    request,
  }) => {
    const slug = `${tag}-gone`
    const otherSlug = `${tag}-stays`
    const doc = await createPublished(slug)
    await createPublished(otherSlug)
    expect((await request.get(`/${slug}`)).status()).toBe(200)
    expect(await (await request.get('/sitemap.xml')).text()).toContain(`/${slug}</loc>`)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await unpublish(page)
    await expect.poll(() => statusOf(slug)).toBe('draft')

    await expect.poll(async () => (await request.get(`/${slug}`)).status()).toBe(404)
    await expect
      .poll(async () => (await request.get('/sitemap.xml')).text())
      .not.toContain(`/${slug}<`)
    expect(await (await request.get('/sitemap.xml')).text()).toContain(`/${otherSlug}</loc>`)
    expect((await request.get(`/${otherSlug}`)).status()).toBe(200)
  })
})
