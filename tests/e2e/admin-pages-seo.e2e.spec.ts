import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import {
  CANONICAL_URL_INVALID,
  PAGE_SEO_DESCRIPTION_TOO_LONG,
  PAGE_SEO_TITLE_TOO_LONG,
} from '../../src/lib/validation/page'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/pages/create'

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

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]
}

async function fillBasics(page: Page, slug: string) {
  await page.goto(CREATE_URL)
  await page.getByLabel('Title').fill(`${tag} ${slug}`)
  await page.getByLabel('Slug').fill(`${tag}-${slug}`)
}

test.describe('SEO fields on a page', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should save a page with no SEO values (S04-AC01, S05-AC01, S07-AC01)', async ({ page }) => {
    await fillBasics(page, 'empty')
    await page.getByRole('button', { name: 'Save Draft' }).click()

    await expect(page).not.toHaveURL(/\/create/)
    const doc = await findBySlug(`${tag}-empty`)
    expect(doc.seo?.title ?? null).toBeNull()
  })

  test('should store valid SEO values and show them again (S04-AC05, S05-AC05, S07-AC03)', async ({
    page,
  }) => {
    await fillBasics(page, 'valid')
    await page.getByLabel('SEO title').fill('A good title')
    await page.getByLabel('SEO description').fill('A short, useful description.')
    await page.getByLabel('Canonical URL').fill('https://example.com/valid')
    await page.getByRole('button', { name: 'Save Draft' }).click()
    await expect(page).not.toHaveURL(/\/create/)

    expect((await findBySlug(`${tag}-valid`)).seo).toMatchObject({
      title: 'A good title',
      description: 'A short, useful description.',
      canonicalUrl: 'https://example.com/valid',
    })
    await page.reload()
    await expect(page.getByLabel('SEO title')).toHaveValue('A good title')
  })

  test('should block a SEO title over 60 characters with an error (S04-AC02, AC04)', async ({
    page,
  }) => {
    await fillBasics(page, 'longtitle')
    await page.getByLabel('SEO title').fill('a'.repeat(61))
    await page.getByRole('button', { name: 'Save Draft' }).click()

    await expect(page.getByText(PAGE_SEO_TITLE_TOO_LONG).first()).toBeVisible()
    await expect(page).toHaveURL(/\/create/)
  })

  test('should block a SEO description over 160 characters with an error (S05-AC02, AC04)', async ({
    page,
  }) => {
    await fillBasics(page, 'longdesc')
    await page.getByLabel('SEO description').fill('a'.repeat(161))
    await page.getByRole('button', { name: 'Save Draft' }).click()

    await expect(page.getByText(PAGE_SEO_DESCRIPTION_TOO_LONG).first()).toBeVisible()
    await expect(page).toHaveURL(/\/create/)
  })

  test('should block an invalid canonical URL with an error (S07-AC02)', async ({ page }) => {
    await fillBasics(page, 'badurl')
    await page.getByLabel('Canonical URL').fill('not a url')
    await page.getByRole('button', { name: 'Save Draft' }).click()

    await expect(page.getByText(CANONICAL_URL_INVALID).first()).toBeVisible()
    await expect(page).toHaveURL(/\/create/)
  })
})

test.describe('SEO rules on the server (S04-AC02, S05-AC02, S07-AC02, AC05)', () => {
  const create = async (seo: Record<string, string>) => {
    const payload = await getPayload({ config })
    return payload.create({
      collection: 'pages',
      data: { title: `${tag} api`, slug: `${tag}-api-${randomBytes(2).toString('hex')}`, seo },
    })
  }

  test('should reject a SEO title of 61 characters sent through the API', async () => {
    await expect(create({ title: 'a'.repeat(61) })).rejects.toThrow()
  })

  test('should reject a SEO description of 161 characters sent through the API', async () => {
    await expect(create({ description: 'a'.repeat(161) })).rejects.toThrow()
  })

  test('should reject a canonical URL that is not absolute sent through the API', async () => {
    await expect(create({ canonicalUrl: '/relative' })).rejects.toThrow()
  })

  test('should accept values at the limits sent through the API', async () => {
    const doc = await create({ title: 'a'.repeat(60), description: 'b'.repeat(160) })
    expect(doc.seo?.title).toHaveLength(60)
  })
})

test.describe('public page SEO (S07-AC04)', () => {
  test('should use the canonical URL and SEO title of the page in the head', async ({ page }) => {
    const payload = await getPayload({ config })
    const slug = `${tag}-public`
    await payload.create({
      collection: 'pages',
      data: {
        title: `${tag} public`,
        slug,
        _status: 'published',
        seo: { title: 'Own SEO title', canonicalUrl: 'https://example.com/own' },
      },
    })

    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle('Own SEO title')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://example.com/own',
    )
  })
})
