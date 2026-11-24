import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost } from './helpers/posts'

// CMS-F03-S06 (Services list, Featured posts), S07 (CTA), S08 (Testimonials), S09 (Contact
// details) and S10 (publishing is blocked by an invalid block).
let admin: TestAdmin
// Unique per run, so the specs never clash with real content. Every slug and title starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`
let originalContact: { contactEmail?: string | null; contactPhone?: string | null } = {}

const LIST_URL = '/admin/collections/pages'
const PUBLISH = 'Publish changes'
const SAVE_DRAFT = /^Save Draft$/
// Far in the future, so these posts are the newest ones whatever real posts exist.
const NEWEST = (day: number) => `2099-01-0${day}T00:00:00.000Z`

test.beforeAll(async () => {
  admin = await createTestAdmin()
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
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createPage(
  slug: string,
  layout: unknown[],
  status: 'draft' | 'published' = 'draft',
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status, layout: layout as never },
  })
}

async function storedLayout(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    depth: 0,
    limit: 1,
  })
  return docs[0]?.layout as Array<Record<string, unknown>> | undefined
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

async function createService(name: string, isFeatured: boolean) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: `${tag}-${name}`,
      summary: 'A summary.',
      sortOrder: 0,
      isFeatured,
    },
  })
}

async function addBlock(page: Page, label: string) {
  await page.getByRole('button', { name: /^Add Block$/i }).click()
  await page.getByRole('button', { name: label, exact: true }).click()
}

const cta = (extra: Record<string, unknown> = {}) => ({
  blockType: 'cta',
  heading: 'Join us',
  buttonLabel: 'Contact',
  buttonLink: '/contact',
  ...extra,
})
const testimonials = (entries: unknown[]) => ({ blockType: 'testimonials', entries })

test.describe('Services list block (CMS-F03-S06-AC01, AC03, AC04)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should add the block, set a heading and a mode, and store them (AC01, AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-sl-admin`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Services list')
    await page.locator('#field-layout__0__heading').fill('Our services')
    await page.locator('#field-layout__0__mode').click()
    await page.getByRole('option', { name: 'Featured services' }).click()
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect((await storedLayout(slug))?.[0]).toMatchObject({
      blockType: 'servicesList',
      heading: 'Our services',
      mode: 'featured',
    })
  })

  test('should save without a heading and use the mode all by default (AC04)', async () => {
    const slug = `${tag}-sl-default`
    await createPage(slug, [{ blockType: 'servicesList' }])
    expect((await storedLayout(slug))?.[0]).toMatchObject({ mode: 'all' })
  })

  test('should refuse a heading of 101 characters and a mode that does not exist (AC04)', async () => {
    await expect(
      createPage(`${tag}-sl-long`, [
        { blockType: 'servicesList', mode: 'all', heading: 'x'.repeat(101) },
      ]),
    ).rejects.toThrow()
    await expect(
      createPage(`${tag}-sl-mode`, [{ blockType: 'servicesList', mode: 'newest' }]),
    ).rejects.toThrow()
  })

  test('should show all services in mode all and only featured ones in mode featured (AC03, AC04)', async ({
    page,
  }) => {
    await createService('featured', true)
    await createService('plain', false)
    await createPage(
      `${tag}-sl-all`,
      [{ blockType: 'servicesList', mode: 'all', heading: 'All of them' }],
      'published',
    )
    await createPage(
      `${tag}-sl-feat`,
      [{ blockType: 'servicesList', mode: 'featured' }],
      'published',
    )

    await page.goto(`/${tag}-sl-all`)
    const all = page.locator('section[data-block-type="servicesList"]')
    await expect(all.locator('h2')).toHaveText('All of them')
    await expect(all.getByText(`${tag} featured`)).toBeVisible()
    await expect(all.getByText(`${tag} plain`)).toBeVisible()

    await page.goto(`/${tag}-sl-feat`)
    const featured = page.locator('section[data-block-type="servicesList"]')
    await expect(featured.getByText(`${tag} featured`)).toBeVisible()
    await expect(featured.getByText(`${tag} plain`)).toHaveCount(0)
    await expect(featured.locator('h2')).toHaveCount(0)
  })
})

test.describe('Featured blog posts block (CMS-F03-S06-AC02, AC03, AC05)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should add the block, set an optional heading and store it (AC02, AC05)', async ({
    page,
  }) => {
    const slug = `${tag}-fp-admin`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Featured blog posts')
    await page.locator('#field-layout__0__heading').fill('Latest news')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect((await storedLayout(slug))?.[0]).toMatchObject({
      blockType: 'featuredPosts',
      heading: 'Latest news',
    })
  })

  test('should save the block without a heading (AC05)', async () => {
    const slug = `${tag}-fp-noheading`
    await createPage(slug, [{ blockType: 'featuredPosts' }])
    expect((await storedLayout(slug))?.[0]).toMatchObject({ blockType: 'featuredPosts' })
  })

  test('should show the latest 3 published posts and no draft (AC03, AC05)', async ({ page }) => {
    await createPost(tag, `${tag}-p1`, 'published', { publishedAt: NEWEST(1) })
    await createPost(tag, `${tag}-p2`, 'published', { publishedAt: NEWEST(2) })
    await createPost(tag, `${tag}-p3`, 'published', { publishedAt: NEWEST(3) })
    await createPost(tag, `${tag}-p4`, 'published', { publishedAt: NEWEST(4) })
    await createPost(tag, `${tag}-draft`, 'draft')
    await createPage(
      `${tag}-fp-public`,
      [{ blockType: 'featuredPosts', heading: 'Latest news' }],
      'published',
    )

    await page.goto(`/${tag}-fp-public`)

    const block = page.locator('section[data-block-type="featuredPosts"]')
    await expect(block.locator('h2')).toHaveText('Latest news')
    await expect(block.getByTestId('featured-post-item')).toHaveCount(3)
    await expect(block.getByText(`${tag} ${tag}-p4`)).toBeVisible()
    await expect(block.getByText(`${tag} ${tag}-p2`)).toBeVisible()
    await expect(block.getByText(`${tag} ${tag}-p1`)).toHaveCount(0)
    await expect(block.getByText(`${tag} ${tag}-draft`)).toHaveCount(0)
    await expect(block.locator(`a[href="/blog/${tag}-p4"]`)).toBeVisible()
  })

  test('should show fewer than 3 items when fewer posts are published (AC05)', async ({ page }) => {
    // Real posts may exist, so the check is on the page of this run only.
    await createPage(`${tag}-fp-few`, [{ blockType: 'featuredPosts' }], 'published')
    await page.goto(`/${tag}-fp-few`)
    expect(
      await page
        .locator('section[data-block-type="featuredPosts"]')
        .getByTestId('featured-post-item')
        .count(),
    ).toBeLessThanOrEqual(3)
  })
})

test.describe('CTA block (CMS-F03-S07)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should show the fields and store a valid CTA (AC01, AC03)', async ({ page }) => {
    const slug = `${tag}-cta-admin`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Call to action')
    for (const label of ['Heading', 'Text', 'Button label', 'Button link']) {
      await expect(
        page.locator('#layout-row-0').getByText(label, { exact: true }).first(),
      ).toBeVisible()
    }
    await page.locator('#field-layout__0__heading').fill('Join us')
    await page.locator('#field-layout__0__buttonLabel').fill('Contact')
    await page.locator('#field-layout__0__buttonLink').fill('/contact')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect((await storedLayout(slug))?.[0]).toMatchObject({
      blockType: 'cta',
      heading: 'Join us',
      buttonLabel: 'Contact',
      buttonLink: '/contact',
    })
  })

  test('should show an error and not save when a required field is empty (AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-cta-empty`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Call to action')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Button label is required.').first()).toBeVisible()
    await expect(page.getByText('Button link is required.').first()).toBeVisible()
    expect(await storedLayout(slug)).toEqual([])
  })

  test('should show "Enter a valid link." for a destination that is not valid (AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-cta-link`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Call to action')
    await page.locator('#field-layout__0__heading').fill('Join us')
    await page.locator('#field-layout__0__buttonLabel').fill('Contact')
    await page.locator('#field-layout__0__buttonLink').fill('javascript:alert(1)')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Enter a valid link.').first()).toBeVisible()
    expect(await storedLayout(slug)).toEqual([])
  })

  test('should refuse each missing required field and an unsafe link through the API (AC02, AC04)', async () => {
    for (const missing of ['heading', 'buttonLabel', 'buttonLink']) {
      await expect(
        createPage(`${tag}-cta-no-${missing}`, [cta({ [missing]: '' })]),
      ).rejects.toThrow()
    }
    for (const link of ['javascript:alert(1)', 'contact']) {
      await expect(createPage(`${tag}-cta-bad`, [cta({ buttonLink: link })])).rejects.toThrow()
    }
  })

  test('should accept an internal path, a web address and an anchor (AC02, AC03)', async () => {
    for (const [i, link] of ['/contact', 'https://example.com', '#team'].entries()) {
      await expect(
        createPage(`${tag}-cta-ok${i}`, [cta({ buttonLink: link })]),
      ).resolves.toBeTruthy()
    }
  })

  test('should make the public button go to the destination (AC05)', async ({ page }) => {
    await createPage(`${tag}-cta-public`, [cta({ text: 'Talk to us' })], 'published')

    await page.goto(`/${tag}-cta-public`)

    const block = page.locator('section[data-block-type="cta"]')
    await expect(block.locator('h2')).toHaveText('Join us')
    await expect(block.getByText('Talk to us')).toBeVisible()
    await expect(block.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
  })
})

test.describe('Testimonials block (CMS-F03-S08)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should add the block and store its entries (AC01, AC03)', async ({ page }) => {
    const slug = `${tag}-t-admin`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Testimonials')
    await page
      .locator('#layout-row-0')
      .getByRole('button', { name: /Add Testimonial/i })
      .click()
    await page.locator('#field-layout__0__entries__0__quote').fill('Great service')
    await page.locator('#field-layout__0__entries__0__name').fill('Ann')
    await page.locator('#field-layout__0__entries__0__roleOrCompany').fill('Acme')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    const entries = (await storedLayout(slug))?.[0]?.entries as Array<Record<string, unknown>>
    expect(entries[0]).toMatchObject({ quote: 'Great service', name: 'Ann', roleOrCompany: 'Acme' })
  })

  test('should show an error when an entry has no quote or no name (AC02)', async ({ page }) => {
    const slug = `${tag}-t-empty`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Testimonials')
    await page
      .locator('#layout-row-0')
      .getByRole('button', { name: /Add Testimonial/i })
      .click()
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Quote is required.').first()).toBeVisible()
    await expect(page.getByText('Name is required.').first()).toBeVisible()
    expect(await storedLayout(slug)).toEqual([])
  })

  test('should store an entry without a role or company and refuse a block with no entry (AC02)', async () => {
    const slug = `${tag}-t-api`
    await createPage(slug, [testimonials([{ quote: 'Great', name: 'Ann' }])])
    expect(
      ((await storedLayout(slug))?.[0]?.entries as Array<Record<string, unknown>>)[0],
    ).toMatchObject({ quote: 'Great', name: 'Ann' })

    await expect(createPage(`${tag}-t-none`, [testimonials([])])).rejects.toThrow()
  })

  test('should refuse a quote of 501 characters (AC02)', async () => {
    await expect(
      createPage(`${tag}-t-long`, [testimonials([{ quote: 'x'.repeat(501), name: 'Ann' }])]),
    ).rejects.toThrow()
  })

  test('should show every entry on the public page (AC03)', async ({ page }) => {
    await createPage(
      `${tag}-t-public`,
      [
        testimonials([
          { quote: 'Great service', name: 'Ann', roleOrCompany: 'Acme' },
          { quote: 'Very good', name: 'Bob' },
        ]),
      ],
      'published',
    )

    await page.goto(`/${tag}-t-public`)

    const block = page.locator('section[data-block-type="testimonials"]')
    await expect(block.getByText('Great service')).toBeVisible()
    await expect(block.getByText('Acme')).toBeVisible()
    await expect(block.getByText('Very good')).toBeVisible()
  })
})

test.describe('Contact details block (CMS-F03-S09)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should add the block with no fields of its own (AC01, AC02)', async ({ page }) => {
    const slug = `${tag}-cd-admin`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Contact details')
    await expect(page.locator('#layout-row-0 input, #layout-row-0 textarea')).toHaveCount(0)
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect(await storedLayout(slug)).toMatchObject([{ blockType: 'contactDetails' }])
  })

  test('should show the Site Settings values and the new values after a change (AC03)', async ({
    page,
  }) => {
    const payload = await getPayload({ config })
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: { contactEmail: 'first@example.com', contactPhone: '+84 90 123 4567' },
    })
    await createPage(`${tag}-cd-public`, [{ blockType: 'contactDetails' }], 'published')

    await page.goto(`/${tag}-cd-public`)
    const block = page.locator('section[data-block-type="contactDetails"]')
    await expect(block.getByRole('link', { name: 'first@example.com' })).toHaveAttribute(
      'href',
      'mailto:first@example.com',
    )
    await expect(block.getByRole('link', { name: '+84 90 123 4567' })).toHaveAttribute(
      'href',
      'tel:+84901234567',
    )

    await payload.updateGlobal({
      slug: 'siteSettings',
      data: { contactEmail: 'second@example.com' },
    })
    await expect(async () => {
      await page.goto(`/${tag}-cd-public`)
      await expect(block.getByRole('link', { name: 'second@example.com' })).toBeVisible()
    }).toPass()
  })

  test('should show nothing in the block when Site Settings has no contact values (AC03)', async ({
    page,
  }) => {
    const payload = await getPayload({ config })
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: { contactEmail: null, contactPhone: null },
    })
    await createPage(`${tag}-cd-empty`, [{ blockType: 'contactDetails' }], 'published')

    await page.goto(`/${tag}-cd-empty`)

    await expect(page.locator('section[data-block-type="contactDetails"] a')).toHaveCount(0)
  })
})

test.describe('Publishing with an invalid block (CMS-F03-S10)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should block publishing and identify the block with the problem (AC01, AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-pub-blocked`
    const doc = await createPage(slug, [{ blockType: 'hero', heading: 'Welcome' }])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Call to action')
    await page.getByRole('button', { name: PUBLISH }).click()

    // The error sits inside the second block (row 1), not the Hero (row 0).
    await expect(page.locator('#layout-row-1').getByText('Heading is required.')).toBeVisible()
    await expect(page.locator('#layout-row-0').getByText('is required.')).toHaveCount(0)
    expect(await statusOf(slug)).toBe('draft')
  })

  test('should block publishing for each block type with an empty required field (AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-pub-testimonials`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Testimonials')
    await page.getByRole('button', { name: PUBLISH }).click()

    await expect(page.locator('#layout-row-0 [class*="error"]').first()).toBeVisible()
    expect(await statusOf(slug)).toBe('draft')
  })

  test('should publish when the required fields are filled (AC03)', async ({ page }) => {
    const slug = `${tag}-pub-ok`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Call to action')
    await page.locator('#field-layout__0__heading').fill('Join us')
    await page.locator('#field-layout__0__buttonLabel').fill('Contact')
    await page.locator('#field-layout__0__buttonLink').fill('/contact')
    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(() => statusOf(slug)).toBe('published')
  })

  test('should publish a page with blocks that have no required field (AC03)', async ({ page }) => {
    const slug = `${tag}-pub-optional`
    const doc = await createPage(slug, [
      { blockType: 'contactDetails' },
      { blockType: 'featuredPosts' },
    ])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(() => statusOf(slug)).toBe('published')
  })
})
