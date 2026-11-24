import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F08-S04 (Services list), S05 (Featured posts), S07 (Testimonials) and S08 (Contact details).
// An empty block is hidden (S04-AC03, S05-AC03, S07-AC03): real services and posts may exist, so
// those cases are covered in tests/unit/block-renderer.spec.tsx. S04-AC04 does not apply: a
// service has no draft state (CMS-F05 Q1).

// Unique per run, so the specs never clash with real content. Every slug, title and filename
// starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`
// Far in the future, so these posts are the newest ones whatever real posts exist.
const NEWEST = (day: number) => `2099-01-0${day}T00:00:00.000Z`

let originalContact: { contactEmail?: string | null; contactPhone?: string | null } = {}

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'siteSettings', depth: 0 })
  originalContact = { contactEmail: settings.contactEmail, contactPhone: settings.contactPhone }
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.updateGlobal({
    slug: 'siteSettings',
    data: {
      contactEmail: originalContact.contactEmail ?? null,
      contactPhone: originalContact.contactPhone ?? null,
    },
  })
  await Promise.all([
    payload.delete({ collection: 'pages', where: { slug: { like: tag } } }),
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
  ])
})

async function createPage(slug: string, layout: unknown[]) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'published', layout: layout as never },
  })
}

async function createService(name: string, extra: { isFeatured?: boolean } = {}) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: `${tag}-${name}`,
      summary: `${tag} summary of ${name}`,
      sortOrder: 0,
      ...extra,
    },
  })
}

const servicesBlock = (mode: 'all' | 'featured', heading?: string) => ({
  blockType: 'servicesList',
  mode,
  ...(heading ? { heading } : {}),
})
const block = (page: Page, type: string) => page.locator(`section[data-block-type="${type}"]`)

test.describe('services list block (PUB-F08-S04)', () => {
  test('should show the services with their heading in the block (AC01)', async ({ page }) => {
    const slug = `${tag}-services`
    await createService('alpha')
    await createService('beta')
    await createPage(slug, [
      { blockType: 'cta', heading: `${tag} Join`, buttonLabel: 'Go', buttonLink: '/contact' },
      servicesBlock('all', `${tag} Our services`),
    ])

    await page.goto(`/${slug}`)
    const section = block(page, 'servicesList')

    await expect(
      section.getByRole('heading', { level: 2, name: `${tag} Our services` }),
    ).toBeVisible()
    await expect(section.getByRole('heading', { level: 3, name: `${tag} alpha` })).toBeVisible()
    await expect(section.getByText(`${tag} summary of beta`)).toBeVisible()
  })

  test('should show only featured services in mode featured and every service in mode all (AC02)', async ({
    page,
  }) => {
    await createService('featured', { isFeatured: true })
    await createService('plain', { isFeatured: false })
    await createPage(`${tag}-featured`, [servicesBlock('featured')])
    await createPage(`${tag}-all`, [servicesBlock('all')])

    await page.goto(`/${tag}-featured`)
    await expect(block(page, 'servicesList').getByText(`${tag} featured`).first()).toBeVisible()
    await expect(page.getByText(`${tag} plain`)).toHaveCount(0)

    await page.goto(`/${tag}-all`)
    await expect(block(page, 'servicesList').getByText(`${tag} plain`).first()).toBeVisible()
  })
})

test.describe('featured posts block (PUB-F08-S05)', () => {
  test('should show published posts and no draft (AC01, AC02)', async ({ page }) => {
    const slug = `${tag}-posts`
    await createPost(tag, `${tag}-live`, 'published', { publishedAt: NEWEST(3) })
    await createPost(tag, `${tag}-hidden`, 'draft')
    await createPage(slug, [{ blockType: 'featuredPosts', heading: `${tag} News` }])

    await page.goto(`/${slug}`)
    const section = block(page, 'featuredPosts')

    await expect(section.getByRole('heading', { level: 2, name: `${tag} News` })).toBeVisible()
    await expect(section.getByRole('link', { name: `${tag} ${tag}-live` })).toBeVisible()
    await expect(page.getByText(`${tag} ${tag}-hidden`)).toHaveCount(0)
  })

  test('should open the post when a visitor clicks it (AC04)', async ({ page }) => {
    const slug = `${tag}-posts-click`
    await createPost(tag, `${tag}-open`, 'published', { publishedAt: NEWEST(4) })
    await createPage(slug, [{ blockType: 'featuredPosts' }])

    await page.goto(`/${slug}`)
    await block(page, 'featuredPosts')
      .getByRole('link', { name: `${tag} ${tag}-open` })
      .click()

    await expect(page).toHaveURL(new RegExp(`/blog/${tag}-open$`))
    await expect(page.getByRole('heading', { level: 1, name: `${tag} ${tag}-open` })).toBeVisible()
  })
})

test.describe('testimonials block (PUB-F08-S07)', () => {
  test('should show every testimonial with its name and role (AC01)', async ({ page }) => {
    const slug = `${tag}-testimonials`
    await createPage(slug, [
      {
        blockType: 'testimonials',
        entries: [
          { quote: `${tag} Great work`, name: 'Ann', roleOrCompany: 'Acme' },
          { quote: `${tag} Very good`, name: 'Bob' },
        ],
      },
    ])

    await page.goto(`/${slug}`)
    const section = block(page, 'testimonials')

    await expect(section.getByText(`${tag} Great work`)).toBeVisible()
    await expect(section.getByText('Acme')).toBeVisible()
    await expect(section.getByText(`${tag} Very good`)).toBeVisible()
  })

  test('should render a page without a testimonials block, because the block is optional (AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-no-testimonials`
    await createPage(slug, [
      { blockType: 'cta', heading: `${tag} Join`, buttonLabel: 'Go', buttonLink: '/contact' },
    ])

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    await expect(block(page, 'testimonials')).toHaveCount(0)
  })
})

test.describe('contact details block (PUB-F08-S08)', () => {
  const setContact = async (data: { contactEmail: string | null; contactPhone: string | null }) => {
    const payload = await getPayload({ config })
    await payload.updateGlobal({ slug: 'siteSettings', data })
  }

  test('should show the Site Settings values as links (AC01)', async ({ page }) => {
    const slug = `${tag}-contact`
    await setContact({ contactEmail: 'hello@example.com', contactPhone: '+84 90 123 4567' })
    await createPage(slug, [{ blockType: 'contactDetails' }])

    await page.goto(`/${slug}`)
    const section = block(page, 'contactDetails')

    await expect(section.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    )
    await expect(section.getByRole('link', { name: '+84 90 123 4567' })).toHaveAttribute(
      'href',
      'tel:+84901234567',
    )
  })

  test('should leave out a contact detail that is not set (AC02)', async ({ page }) => {
    const slug = `${tag}-contact-email`
    await setContact({ contactEmail: 'only@example.com', contactPhone: null })
    await createPage(slug, [{ blockType: 'contactDetails' }])

    await page.goto(`/${slug}`)
    const section = block(page, 'contactDetails')

    await expect(section.getByRole('link')).toHaveCount(1)
    await expect(section.getByRole('link', { name: 'only@example.com' })).toBeVisible()
  })

  test('should hide the whole block when no contact detail is set (AC02)', async ({ page }) => {
    const slug = `${tag}-contact-none`
    await setContact({ contactEmail: null, contactPhone: null })
    await createPage(slug, [{ blockType: 'contactDetails' }])

    await page.goto(`/${slug}`)

    await expect(block(page, 'contactDetails')).toHaveCount(0)
  })

  test('should show the new values after Site Settings changes (AC03)', async ({ page }) => {
    const slug = `${tag}-contact-change`
    await setContact({ contactEmail: 'first@example.com', contactPhone: null })
    await createPage(slug, [{ blockType: 'contactDetails' }])
    await page.goto(`/${slug}`)
    await expect(block(page, 'contactDetails').getByText('first@example.com')).toBeVisible()

    await setContact({ contactEmail: 'second@example.com', contactPhone: null })

    // The ticket allows 60 seconds. Poll up to that limit instead of waiting it out.
    await expect
      .poll(async () => (await page.request.get(`/${slug}`)).text(), { timeout: 60_000 })
      .toContain('second@example.com')
  })
})
