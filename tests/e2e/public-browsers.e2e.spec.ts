import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { pageOverflow } from './helpers/layout'

// PUB-F10-S09. Runs in every browser project of playwright.config.ts: Chrome, Edge (CI only),
// Firefox and Safari on desktop, Chrome on Android and Safari on iOS. Playwright ships one version
// of each browser, so the "latest two versions" rule is held by `browserslist` (see the unit test
// tests/unit/browser-support.spec.ts) and the README, not by this spec.
const tag = `e2e${randomBytes(3).toString('hex')}`
const pageSlug = `${tag}-browsers`

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Browsers`,
      slug: pageSlug,
      _status: 'published',
      layout: [
        {
          blockType: 'hero',
          heading: `${tag} Hero`,
          buttonLabel: 'Contact us',
          buttonLink: '/contact',
        },
      ],
    } as never,
  })
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
})

test.describe('major browsers (PUB-F10-S09)', () => {
  test('should show the home page, a content page and the blog without sideways scroll (AC01, AC02)', async ({
    page,
  }) => {
    for (const path of ['/', `/${pageSlug}`, '/blog']) {
      await page.goto(path)

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    }
    await page.goto(`/${pageSlug}`)
    await expect(page.getByRole('link', { name: 'Contact us' })).toBeVisible()
  })

  test('should open the main menu the way the screen allows (AC01, AC02)', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')

    if (isMobile) {
      await page.getByRole('button', { name: 'Open menu' }).tap()
      await expect(
        page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Blog' }),
      ).toBeVisible()
    } else {
      await expect(
        page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Blog' }),
      ).toBeVisible()
    }
  })
})
