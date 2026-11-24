import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import type { Page as CmsPage } from '../../src/payload-types'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'
const LABELS = [
  'Hero',
  'Rich text',
  'Image with text',
  'Services list',
  'Featured blog posts',
  'Call to action',
  'Testimonials',
  'Contact details',
]

// Image with text needs an image from Media, so these specs build it in its own file.
type BlockType = Exclude<NonNullable<CmsPage['layout']>[number]['blockType'], 'imageWithText'>

// Blocks with required fields (CMS-F03-S04, S06 to S08) need valid data to be stored.
const blockOf = (blockType: BlockType): NonNullable<CmsPage['layout']>[number] => {
  switch (blockType) {
    case 'hero':
      return { blockType, heading: 'Heading' }
    case 'richText':
      return { blockType, content: content(paragraph('Text')) }
    case 'servicesList':
      return { blockType, mode: 'all' }
    case 'cta':
      return { blockType, heading: 'Heading', buttonLabel: 'Go', buttonLink: '/contact' }
    case 'testimonials':
      return { blockType, entries: [{ quote: 'Great', name: 'Ann' }] }
    default:
      return { blockType }
  }
}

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

async function createPage(
  slug: string,
  types: BlockType[],
  status: 'draft' | 'published' = 'draft',
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: {
      title: `${tag} ${slug}`,
      slug,
      _status: status,
      layout: types.map(blockOf),
    },
  })
}

async function storedTypes(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]?.layout?.map((block) => block.blockType)
}

const rowLabels = (page: Page) => page.locator('[id^="layout-row-"]')

async function openAddMenu(page: Page) {
  await page.getByRole('button', { name: /^Add Block$/i }).click()
}

async function save(page: Page) {
  await page.getByRole('button', { name: /^Save Draft$/ }).click()
  await expect(page.getByText(/updated successfully/i).first()).toBeVisible()
}

test.describe('add a block (CMS-F03-S01)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should list only the supported block types (AC01)', async ({ page }) => {
    const doc = await createPage(`${tag}-menu`, ['hero', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openAddMenu(page)

    for (const label of LABELS) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible()
    }
    await expect(page.getByRole('button', { name: 'Gallery', exact: true })).toHaveCount(0)
  })

  test('should add a block of the chosen type (AC02)', async ({ page }) => {
    const slug = `${tag}-add`
    const doc = await createPage(slug, ['hero'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openAddMenu(page)
    await page.getByRole('button', { name: 'Contact details', exact: true }).click()
    await save(page)

    expect(await storedTypes(slug)).toContain('contactDetails')
  })

  test('should place the new block at the end of the layout (AC03)', async ({ page }) => {
    const slug = `${tag}-end`
    const doc = await createPage(slug, ['hero', 'richText', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openAddMenu(page)
    await page.getByRole('button', { name: 'Contact details', exact: true }).click()
    await expect(rowLabels(page)).toHaveCount(4)
    await expect(rowLabels(page).last()).toContainText('Contact details')
    await save(page)

    expect(await storedTypes(slug)).toEqual(['hero', 'richText', 'cta', 'contactDetails'])
  })
})

test.describe('editor states (CMS-F03-S13)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should show a prompt to add a block when the page has no blocks (AC01)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-empty`, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByTestId('no-blocks-prompt')).toBeVisible()
  })

  test('should hide the prompt once a block is added (AC01)', async ({ page }) => {
    const doc = await createPage(`${tag}-prompt`, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openAddMenu(page)
    await page.getByRole('button', { name: 'Hero', exact: true }).click()

    await expect(page.getByTestId('no-blocks-prompt')).toHaveCount(0)
  })

  test('should refuse a save with a block of an unknown type (AC03)', async () => {
    const payload = await getPayload({ config })
    await expect(
      payload.create({
        collection: 'pages',
        data: {
          title: `${tag} invalid`,
          slug: `${tag}-invalid`,
          _status: 'draft',
          layout: [{ blockType: 'gallery' } as never],
        },
      }),
    ).rejects.toThrow()
  })

  test('should use a list of blocks and no visual canvas (AC04)', async ({ page }) => {
    const doc = await createPage(`${tag}-structured`, ['hero', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(rowLabels(page)).toHaveCount(2)
    await expect(page.locator('canvas')).toHaveCount(0)
  })
})

test.describe('reorder blocks (CMS-F03-S03)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  async function dragLastToFirst(page: Page) {
    const handle = (index: number) => page.locator(`#layout-row-${index} .collapsible__drag`)
    const from = await handle(2).boundingBox()
    const to = await handle(0).boundingBox()
    if (!from || !to) throw new Error('Drag handles are not visible.')
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(to.x + to.width / 2, to.y - 5, { steps: 20 })
    await page.mouse.up()
  }

  test('should show the new order and keep it after save and reopen (AC01, AC02, AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-order`
    const doc = await createPage(slug, ['hero', 'richText', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await dragLastToFirst(page)
    await expect(rowLabels(page).first()).toContainText('Call to action')
    await save(page)

    expect(await storedTypes(slug)).toEqual(['cta', 'hero', 'richText'])
    await page.reload()
    await expect(rowLabels(page).first()).toContainText('Call to action')
  })

  test('should show the stored order on the public page (AC03)', async ({ page }) => {
    const slug = `${tag}-public-order`
    await createPage(slug, ['cta', 'hero', 'richText'], 'published')

    await page.goto(`/${slug}`)

    const types = await page
      .locator('section[data-block-type]')
      .evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.blockType))
    expect(types).toEqual(['cta', 'hero', 'richText'])
  })

  test('should not show the blocks of a draft page to a visitor (AC03)', async ({ page }) => {
    const slug = `${tag}-draft-order`
    await createPage(slug, ['hero'])

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(404)
  })
})

test.describe('remove a block (CMS-F03-S02)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  async function clickRemove(page: Page, row: number) {
    await page.locator(`#layout-row-${row} .array-actions__toggle`).click()
    await page.locator('.array-actions__remove').click()
  }

  test('should remove the block after the administrator confirms (AC01)', async ({ page }) => {
    const slug = `${tag}-remove`
    const doc = await createPage(slug, ['hero', 'richText', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await clickRemove(page, 1)
    await expect(rowLabels(page)).toHaveCount(3)
    await page.getByRole('button', { name: 'Remove', exact: true }).click()

    await expect(rowLabels(page)).toHaveCount(2)
    await save(page)
    expect(await storedTypes(slug)).toEqual(['hero', 'cta'])
  })

  test('should keep the block when the administrator cancels (AC02)', async ({ page }) => {
    const doc = await createPage(`${tag}-cancel`, ['hero', 'cta'])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await clickRemove(page, 0)
    await page.getByRole('button', { name: 'Cancel', exact: true }).last().click()

    await expect(rowLabels(page)).toHaveCount(2)
  })

  test('should not show a removed block on the public page after save (AC03)', async ({ page }) => {
    const slug = `${tag}-remove-public`
    const doc = await createPage(slug, ['hero', 'cta'], 'published')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await clickRemove(page, 0)
    await page.getByRole('button', { name: 'Remove', exact: true }).click()
    await page.getByRole('button', { name: /^Publish changes$/ }).click()
    await expect.poll(() => storedTypes(slug)).toEqual(['cta'])

    await page.goto(`/${slug}`)
    await expect(page.locator('section[data-block-type]')).toHaveCount(1)
    await expect(page.locator('section[data-block-type="hero"]')).toHaveCount(0)
  })
})

test.describe('block limit (CMS-F03-S12)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  const many = (count: number) => Array.from({ length: count }, () => 'hero' as BlockType)

  test('should open a page with 30 blocks and stay usable (AC01)', async ({ page }) => {
    const doc = await createPage(`${tag}-many`, many(30))
    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(rowLabels(page)).toHaveCount(30)
    await expect(page.getByRole('button', { name: /^Save Draft$/ })).toBeEnabled()
  })

  test('should refuse a page with 31 blocks (AC02)', async () => {
    await expect(createPage(`${tag}-over`, many(31))).rejects.toThrow()
  })

  test('should show a message when the page has 30 blocks (AC03)', async ({ page }) => {
    const doc = await createPage(`${tag}-limit`, many(30))
    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByTestId('block-limit-message')).toContainText('at most 30 blocks')
    await expect(rowLabels(page)).toHaveCount(30)
  })

  test('should not show the limit message below 30 blocks (AC03)', async ({ page }) => {
    const doc = await createPage(`${tag}-below`, many(7))
    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByTestId('block-limit-message')).toHaveCount(0)
  })
})
