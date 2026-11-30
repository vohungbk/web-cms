import { randomBytes } from 'node:crypto'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F09-S08 (Generate Sitemap), S06 (readable slugs), S07 (hide non-public content) and the
// empty and error states of S11 are covered in the unit specs. The sitemap origin depends on the
// port the server runs on, so the checks look at the path of each entry only. Every record of
// this run starts with the tag, and the spec deletes them.
const tag = `e2e${randomBytes(3).toString('hex')}`
const PUBLISHED_AT = '2026-10-21T00:00:00.000Z'

async function createPage(slug: string, status: 'draft' | 'published' = 'published') {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status },
  })
}

async function paths(request: APIRequestContext) {
  const xml = await (await request.get('/sitemap.xml')).text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
}

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
})

test.describe('sitemap', () => {
  test('should list published pages, posts and services and leave out drafts (S08 AC01 to AC03, S07 AC01 to AC03)', async ({
    request,
    page,
  }) => {
    const payload = await getPayload({ config })
    await createPage(`${tag}-live`)
    await createPage(`${tag}-draft`, 'draft')
    await createPost(tag, `${tag}-live-post`, 'published', { publishedAt: PUBLISHED_AT })
    await createPost(tag, `${tag}-draft-post`, 'draft')
    await payload.create({
      collection: 'services',
      data: {
        title: `${tag} Audit`,
        slug: `${tag}-audit`,
        summary: 'A short summary.',
        sortOrder: 0,
      },
    })

    const listed = await paths(request)

    expect(listed).toContain(`/${tag}-live`)
    expect(listed).toContain(`/blog/${tag}-live-post`)
    expect(listed).toContain(`/services/${tag}-audit`)
    expect(listed).not.toContain(`/${tag}-draft`)
    expect(listed).not.toContain(`/blog/${tag}-draft-post`)
    // Content that is not in the sitemap is not public either.
    expect((await page.goto(`/${tag}-draft`))?.status()).toBe(404)
    expect((await page.goto(`/blog/${tag}-draft-post`))?.status()).toBe(404)
  })

  test('should add a URL once content is published and remove it once it is unpublished (S08 AC04, AC05)', async ({
    request,
    page,
  }) => {
    const payload = await getPayload({ config })
    const created = await createPage(`${tag}-toggle`, 'draft')
    expect(await paths(request)).not.toContain(`/${tag}-toggle`)

    await payload.update({ collection: 'pages', id: created.id, data: { _status: 'published' } })
    expect(await paths(request)).toContain(`/${tag}-toggle`)

    await payload.update({ collection: 'pages', id: created.id, data: { _status: 'draft' } })
    expect(await paths(request)).not.toContain(`/${tag}-toggle`)
    expect((await page.goto(`/${tag}-toggle`))?.status()).toBe(404)
  })

  test('should list only the new address after a slug changes (S06 AC01 to AC04)', async ({
    request,
    page,
  }) => {
    const payload = await getPayload({ config })
    const created = await createPage(`${tag}-old-name`)

    await payload.update({ collection: 'pages', id: created.id, data: { slug: `${tag}-new-name` } })

    const listed = await paths(request)
    expect(listed).toContain(`/${tag}-new-name`)
    expect(listed).not.toContain(`/${tag}-old-name`)
    expect((await page.goto(`/${tag}-old-name`))?.status()).toBe(404)
    expect((await page.goto(`/${tag}-new-name`))?.status()).toBe(200)
  })
})
