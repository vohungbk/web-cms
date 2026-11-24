import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { HOME_SLUG } from '../../src/lib/home'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost } from './helpers/posts'

// PUB-F01-S03 (Featured services), S04 (Selected content) and S07 (Hide unpublished content).
// Home is the CMS page with the slug "home" and it is the only page with that slug, so the specs
// run one after the other. Any Home page that already exists is moved aside and put back.
// A service has no draft state (CMS-F05 Q1), so the "unpublished service" cases do not apply.
// The "nothing to show" cases (S03 AC03, AC05, S04 AC04) depend on all content in the database, so
// they are covered in tests/unit/home-sections.spec.tsx.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
// Far in the future, so these posts are the newest ones whatever real posts exist.
const NEWEST = (day: number) => `2099-01-0${day}T00:00:00.000Z`

const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }

let admin: TestAdmin
let movedHomeId: number | string | undefined
let hiddenLaterId: number | string

const SERVICES_HEADING = `${tag} How we help`
const POSTS_HEADING = `${tag} From the blog`

async function createService(name: string, sortOrder: number, isFeatured: boolean) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: `${tag}-${name}`,
      summary: `${tag} summary of ${name}`,
      sortOrder,
      isFeatured,
    },
  })
}

async function signIn(page: Page) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
}

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: HOME_SLUG } },
    draft: true,
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedHomeId = existing.docs[0].id
    await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { slug: `${tag}-moved-home` },
      draft: true,
    })
  }

  // Second created, first by sort order, so the order is not the creation order.
  await createService('second', -999998, true)
  await createService('first', -999999, true)
  await createService('plain', -999997, false)

  // Four published posts and one draft. The home shows the newest three.
  await createPost(tag, `${tag}-oldest`, 'published', { publishedAt: NEWEST(1) })
  await createPost(tag, `${tag}-middle`, 'published', { publishedAt: NEWEST(2) })
  await createPost(tag, `${tag}-recent`, 'published', { publishedAt: NEWEST(3) })
  hiddenLaterId = (await createPost(tag, `${tag}-latest`, 'published', { publishedAt: NEWEST(4) }))
    .id
  await createPost(tag, `${tag}-draft`, 'draft')

  await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Home`,
      slug: HOME_SLUG,
      _status: 'published',
      layout: [
        { blockType: 'hero', heading: `${tag} Hero` },
        { blockType: 'servicesList', mode: 'featured', heading: SERVICES_HEADING },
        { blockType: 'featuredPosts', heading: POSTS_HEADING },
      ] as never,
    },
  })
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'pages',
    where: { or: [{ slug: { like: tag } }, { title: { like: tag } }] },
  })
  if (movedHomeId) {
    await payload.update({
      collection: 'pages',
      id: movedHomeId,
      data: { slug: HOME_SLUG },
      draft: true,
    })
  }
  await Promise.all([
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

const servicesSection = (page: Page) => page.locator('section[data-block-type="servicesList"]')
const postsSection = (page: Page) => page.locator('section[data-block-type="featuredPosts"]')

test.describe('Featured services (PUB-F01-S03)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the featured services with a link to all services (AC01)', async ({ page }) => {
    await page.goto('/')
    const section = servicesSection(page)

    await expect(section.getByRole('heading', { level: 2, name: SERVICES_HEADING })).toBeVisible()
    await expect(section.getByRole('heading', { level: 3, name: `${tag} first` })).toBeVisible()
    await expect(section.getByRole('heading', { level: 3, name: `${tag} second` })).toBeVisible()
    await expect(section.getByText(`${tag} plain`)).toHaveCount(0)
    await expect(section.getByRole('link', { name: /^All services/ })).toHaveAttribute(
      'href',
      '/services',
    )
  })

  test('should show the featured services in sort order (AC02)', async ({ page }) => {
    await page.goto('/')
    // The section streams in, so wait for the last service before reading the order.
    await expect(
      servicesSection(page).getByRole('heading', { level: 3, name: `${tag} second` }),
    ).toBeVisible()

    const titles = await servicesSection(page).getByRole('heading', { level: 3 }).allTextContents()

    expect(titles.indexOf(`${tag} first`)).toBeGreaterThanOrEqual(0)
    expect(titles.indexOf(`${tag} first`)).toBeLessThan(titles.indexOf(`${tag} second`))
  })

  test('should send the visitor to the Services address when they click All services (AC01)', async ({
    page,
  }) => {
    await page.goto('/')

    await servicesSection(page)
      .getByRole('link', { name: /^All services/ })
      .click()

    // The Services page itself comes with its own feature, so only the address is checked.
    await expect(page).toHaveURL(/\/services$/)
  })

  test('should remove a service from the section when it is no longer featured (E5)', async ({
    page,
  }) => {
    await signIn(page)
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'services',
      where: { slug: { equals: `${tag}-second` } },
      limit: 1,
      depth: 0,
    })
    const response = await page.request.patch(`/api/services/${docs[0].id}`, {
      data: { isFeatured: false },
    })
    expect(response).toBeOK()

    await page.goto('/')

    await expect(servicesSection(page).getByText(`${tag} second`)).toHaveCount(0)
    await expect(servicesSection(page).getByText(`${tag} first`)).toBeVisible()
  })
})

test.describe('Selected content (PUB-F01-S04)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the latest 3 published posts, each with a link (AC01, AC03)', async ({
    page,
  }) => {
    await page.goto('/')
    const section = postsSection(page)

    await expect(section.getByRole('heading', { level: 2, name: POSTS_HEADING })).toBeVisible()
    await expect(section.getByRole('link', { name: `${tag} ${tag}-latest` })).toBeVisible()
    await expect(section.getByRole('link', { name: `${tag} ${tag}-recent` })).toBeVisible()
    await expect(section.getByRole('link', { name: `${tag} ${tag}-middle` })).toBeVisible()
    await expect(section.getByText(`${tag} ${tag}-oldest`)).toHaveCount(0)
    await expect(section.getByTestId('featured-post-item')).toHaveCount(3)
  })

  test('should open the Blog detail page when the visitor clicks a post (AC02)', async ({
    page,
  }) => {
    await page.goto('/')

    await postsSection(page)
      .getByRole('link', { name: `${tag} ${tag}-recent` })
      .click()

    await expect(page).toHaveURL(new RegExp(`/blog/${tag}-recent$`))
    await expect(
      page.getByRole('heading', { level: 1, name: `${tag} ${tag}-recent` }),
    ).toBeVisible()
  })

  test('should link to all articles', async ({ page }) => {
    await page.goto('/')

    await expect(postsSection(page).getByRole('link', { name: /^All articles/ })).toHaveAttribute(
      'href',
      '/blog',
    )
  })

  test('should drop a post from the section when it is unpublished later (AC05)', async ({
    page,
  }) => {
    await signIn(page)
    const response = await page.request.patch(`/api/posts/${hiddenLaterId}`, {
      data: { _status: 'draft' },
    })
    expect(response).toBeOK()

    await page.goto('/')

    await expect(postsSection(page).getByText(`${tag} ${tag}-latest`)).toHaveCount(0)
    // The next newest post takes its place, so the section still shows 3.
    await expect(
      postsSection(page).getByRole('link', { name: `${tag} ${tag}-oldest` }),
    ).toBeVisible()
    await expect(postsSection(page).getByTestId('featured-post-item')).toHaveCount(3)
  })
})

test.describe('Hide unpublished content (PUB-F01-S07)', () => {
  test.use({ viewport: DESKTOP })

  test('should never show a draft post on Home (AC01, AC04)', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByText(`${tag} ${tag}-draft`)).toHaveCount(0)
  })

  test('should show an administrator only published content on the public Home (AC05)', async ({
    page,
  }) => {
    await signIn(page)

    await page.goto('/')

    await expect(postsSection(page).getByText(`${tag} ${tag}-recent`).first()).toBeVisible()
    await expect(page.getByText(`${tag} ${tag}-draft`)).toHaveCount(0)
  })
})

test.describe('Home sections design (PUB-F01 Figma Home)', () => {
  const sizes = (page: Page) =>
    page.evaluate(() => {
      const box = (element: Element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
          paddingTop: style.paddingTop,
          paddingLeft: style.paddingLeft,
          paddingRight: style.paddingRight,
          borderTopWidth: style.borderTopWidth,
          borderRadius: style.borderTopLeftRadius,
          columns: style.gridTemplateColumns.split(' ').length,
        }
      }
      const find = (selector: string) => document.querySelector(selector)!
      const services = 'section[data-block-type="servicesList"]'
      const posts = 'section[data-block-type="featuredPosts"]'
      return {
        servicesBand: box(find(services)),
        servicesHeading: box(find(`${services} h2`)),
        servicesGrid: box(find(`${services} ul`)),
        serviceCard: box(find(`${services} li`)),
        serviceTitle: box(find(`${services} li h3`)),
        serviceSummary: box(find(`${services} li p`)),
        postsBand: box(find(posts)),
        postCard: box(find(`${posts} li`)),
        postTitle: box(find(`${posts} li h3`)),
        postDate: box(find(`${posts} li time`)),
        link: box(find(`${services} a[href="/services"]`)),
      }
    })

  test('should match the Figma desktop numbers at 1280 px', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.servicesBand).toMatchObject({ paddingTop: '80px', paddingLeft: '40px' })
    expect(found.servicesHeading).toMatchObject({ fontSize: '32px', lineHeight: '38px' })
    expect(found.servicesGrid.columns).toBe(3)
    expect(found.serviceCard).toMatchObject({
      width: 384,
      paddingTop: '32px',
      borderTopWidth: '1px',
      borderRadius: '12px',
    })
    expect(found.serviceTitle).toMatchObject({ fontSize: '24px', lineHeight: '31px' })
    expect(found.serviceSummary).toMatchObject({ fontSize: '16px', lineHeight: '26px' })
    expect(found.link).toMatchObject({ fontSize: '18px', lineHeight: '24px' })
    expect(found.postsBand).toMatchObject({ paddingTop: '80px', paddingLeft: '40px' })
    expect(found.postCard.width).toBe(384)
    expect(found.postTitle).toMatchObject({ fontSize: '24px', lineHeight: '31px' })
    expect(found.postDate).toMatchObject({ fontSize: '14px', lineHeight: '21px' })
  })

  test('should match the Figma tablet numbers at 768 px', async ({ page }) => {
    await page.setViewportSize(TABLET)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.servicesBand).toMatchObject({ paddingTop: '64px', paddingLeft: '24px' })
    expect(found.servicesHeading).toMatchObject({ fontSize: '32px', lineHeight: '38px' })
    expect(found.servicesGrid.columns).toBe(2)
  })

  test('should match the Figma mobile numbers at 375 px', async ({ page }) => {
    await page.setViewportSize(MOBILE)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.servicesBand).toMatchObject({ paddingTop: '48px', paddingLeft: '16px' })
    expect(found.servicesHeading).toMatchObject({ fontSize: '26px', lineHeight: '31px' })
    expect(found.servicesGrid.columns).toBe(1)
    expect(found.serviceCard.width).toBe(343)
  })
})
