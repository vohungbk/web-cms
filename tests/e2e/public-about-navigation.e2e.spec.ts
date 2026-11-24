import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { ABOUT_SLUG } from '../../src/lib/about'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

// PUB-F02-S03 (Call to action and navigation) and S05 (Metadata and states).
// About is the CMS page with the slug "about" and it is the only page with that slug, so the specs
// run one after the other. Any About page that already exists is moved aside and put back.
// The Services and Contact pages come with their own features, so the navigation checks stop at
// the address. Loading and error states depend on timing, so they are covered in the unit specs.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const SEO_TITLE = `${tag} About us`
const SEO_DESCRIPTION = `${tag} Who we are`
const CTA_HEADING = `${tag} Good work starts with a conversation`

let admin: TestAdmin
let aboutId: number | string
let movedAbout: { id: number | string; status: 'draft' | 'published' } | undefined

const cta = (buttonLink: string) => ({
  blockType: 'cta',
  heading: CTA_HEADING,
  text: `${tag} Get to know us`,
  buttonLabel: 'Contact us',
  buttonLink,
})

// Edits go through the running server, so its cache is refreshed the way an administrator's save does.
async function saveAsAdmin(page: Page, data: Record<string, unknown>) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  const response = await page.request.patch(`/api/pages/${aboutId}`, { data })
  expect(response).toBeOK()
}

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  // The published copy of an existing About page keeps its slug until it is saved without a
  // draft, so it is moved aside that way. It keeps its publication state and is put back after.
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: ABOUT_SLUG } },
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedAbout = { id: existing.docs[0].id, status: existing.docs[0]._status ?? 'draft' }
    await payload.update({
      collection: 'pages',
      id: movedAbout.id,
      data: { slug: `${tag}-moved-about`, _status: movedAbout.status },
    })
  }
  const about = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} About`,
      slug: ABOUT_SLUG,
      _status: 'published',
      seo: { title: SEO_TITLE, description: SEO_DESCRIPTION },
      layout: [
        { blockType: 'hero', heading: `${tag} Shared ambition` },
        { blockType: 'richText', content: content(paragraph(`${tag} placeholder copy`)) },
        cta('/contact'),
      ] as never,
    },
  })
  aboutId = about.id
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Only the page this spec created is deleted, never a page found by its slug.
  if (aboutId) await payload.delete({ collection: 'pages', id: aboutId })
  if (movedAbout) {
    await payload.update({
      collection: 'pages',
      id: movedAbout.id,
      data: { slug: ABOUT_SLUG, _status: movedAbout.status },
    })
  }
  await admin?.remove()
})

test.describe('Call to action and navigation (PUB-F02-S03)', () => {
  test.use({ viewport: DESKTOP })

  test('should open the configured destination when the visitor clicks the call to action (AC01)', async ({
    page,
  }) => {
    await saveAsAdmin(page, { layout: [cta('/blog')] })
    await page.goto(`/${ABOUT_SLUG}`)

    await page.getByRole('link', { name: 'Contact us' }).last().click()

    await expect(page).toHaveURL(/\/blog$/)
  })

  test('should reach the Contact address from the call to action (AC03)', async ({ page }) => {
    await saveAsAdmin(page, { layout: [cta('/contact')] })
    await page.goto(`/${ABOUT_SLUG}`)

    await page.locator('section[data-block-type="cta"]').getByRole('link').click()

    await expect(page).toHaveURL(/\/contact$/)
  })

  for (const [label, path] of [
    ['Home', '/'],
    ['Services', '/services'],
    ['Blog', '/blog'],
    ['Contact', '/contact'],
  ] as const) {
    test(`should open ${label} from the main navigation (AC02, AC04)`, async ({ page }) => {
      await page.goto(`/${ABOUT_SLUG}`)

      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: label })
        .click()

      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : `${path}$`}`))
    })
  }

  test('should mark About as the current page in the main navigation', async ({ page }) => {
    await page.goto(`/${ABOUT_SLUG}`)

    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }),
    ).toHaveAttribute('aria-current', 'page')
  })
})

test.describe('Metadata and states (PUB-F02-S05)', () => {
  test.use({ viewport: DESKTOP })

  test('should render the title, description and social data from the CMS (AC01)', async ({
    page,
  }) => {
    await page.goto(`/${ABOUT_SLUG}`)

    await expect(page).toHaveTitle(SEO_TITLE)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      SEO_DESCRIPTION,
    )
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', SEO_TITLE)
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      SEO_DESCRIPTION,
    )
  })

  test('should show the page in the Success state once it has loaded (AC04)', async ({ page }) => {
    const response = await page.goto(`/${ABOUT_SLUG}`)

    expect(response?.status()).toBe(200)
    await expect(
      page.getByRole('heading', { level: 1, name: `${tag} Shared ambition` }),
    ).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('should show the copy an administrator saves, with no code change (AC05)', async ({
    page,
  }) => {
    await page.goto(`/${ABOUT_SLUG}`)
    await expect(page.getByText(`${tag} placeholder copy`)).toBeVisible()

    await saveAsAdmin(page, {
      layout: [
        { blockType: 'hero', heading: `${tag} Shared ambition` },
        { blockType: 'richText', content: content(paragraph(`${tag} final client copy`)) },
        cta('/contact'),
      ],
    })
    await page.goto(`/${ABOUT_SLUG}`)

    await expect(page.getByText(`${tag} final client copy`)).toBeVisible()
    await expect(page.getByText(`${tag} placeholder copy`)).toHaveCount(0)
  })
})
