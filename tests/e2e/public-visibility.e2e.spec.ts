import { randomBytes } from 'node:crypto'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'

// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
})

async function createPage(slug: string, status: 'draft' | 'published', title = `${tag} ${slug}`) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'pages', data: { title, slug, _status: status } })
}

// The visitor is not signed in: the request fixture carries no session.
async function expectNoPageData(request: APIRequestContext, doc: { id: number | string }) {
  const urls = ['/api/pages?draft=true', `/api/pages/${doc.id}?draft=true`, '/api/pages/versions']
  for (const url of urls) {
    const response = await request.get(url)
    expect([401, 403], url).toContain(response.status())
    expect(await response.text(), url).not.toContain(tag)
  }

  const graphql = await request.post('/api/graphql', {
    data: { query: '{ Pages { docs { title slug } } }' },
  })
  expect(await graphql.text()).not.toContain(tag)
}

test.describe('visitor', () => {
  test('should render a published page and nothing else (CMS-F02-S08-AC01)', async ({
    page,
    request,
  }) => {
    const live = `${tag}-live`
    const hidden = `${tag}-hidden`
    await createPage(live, 'published', `${tag} Live page`)
    await createPage(hidden, 'draft')

    await page.goto(`/${live}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} Live page` })).toBeVisible()
    expect((await request.get(`/${hidden}`)).status()).toBe(404)
  })

  test('should see the published content of a page that has unpublished changes (CMS-F02-S08-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-changed`
    const doc = await createPage(slug, 'published', `${tag} Published title`)
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'pages',
      id: doc.id,
      draft: true,
      data: { title: `${tag} Draft title`, _status: 'draft' },
    })

    await page.goto(`/${slug}`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${tag} Published title`)
    await expect(page.getByText(`${tag} Draft title`)).toHaveCount(0)
  })

  test('should get not found for a draft page (CMS-F02-S08-AC02)', async ({ request }) => {
    const slug = `${tag}-draft`
    await createPage(slug, 'draft')

    expect((await request.get(`/${slug}`)).status()).toBe(404)
    expect((await request.get(`/${slug}?draft=true`)).status()).toBe(404)
  })

  test('should not read a draft page through the data API (CMS-F02-S08-AC02)', async ({
    request,
  }) => {
    const doc = await createPage(`${tag}-api-draft`, 'draft')

    await expectNoPageData(request, doc)
  })

  test('should not list a draft page in the sitemap (CMS-F02-S08-AC02)', async ({ request }) => {
    await createPage(`${tag}-map-draft`, 'draft')

    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(`/${tag}-map-draft`)
  })

  test('should get not found for an unpublished page (CMS-F02-S08-AC03)', async ({ request }) => {
    const slug = `${tag}-unpublished`
    const doc = await createPage(slug, 'published')
    expect((await request.get(`/${slug}`)).status()).toBe(200)
    const payload = await getPayload({ config })
    await payload.update({ collection: 'pages', id: doc.id, data: { _status: 'draft' } })

    await expect.poll(async () => (await request.get(`/${slug}`)).status()).toBe(404)
  })

  test('should not read an unpublished page through the data API (CMS-F02-S08-AC03)', async ({
    request,
  }) => {
    const doc = await createPage(`${tag}-api-unpublished`, 'published')
    const payload = await getPayload({ config })
    await payload.update({ collection: 'pages', id: doc.id, data: { _status: 'draft' } })

    await expectNoPageData(request, doc)
  })
})
