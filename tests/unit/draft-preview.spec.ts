// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => {
  class NotFound extends Error {}
  return {
    NotFound,
    auth: vi.fn(),
    findByID: vi.fn(),
    find: vi.fn(),
    enable: vi.fn(),
    disable: vi.fn(),
    isEnabled: { value: false },
    cookieSet: vi.fn(),
    cookieDelete: vi.fn(),
    cookieGet: vi.fn(),
  }
})

vi.mock('payload', () => ({
  NotFound: m.NotFound,
  getPayload: async () => ({ auth: m.auth, findByID: m.findByID, find: m.find }),
}))
vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ APP_ENV: 'local' }) }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  draftMode: async () => ({
    get isEnabled() {
      return m.isEnabled.value
    },
    enable: m.enable,
    disable: m.disable,
  }),
  cookies: async () => ({ set: m.cookieSet, delete: m.cookieDelete, get: m.cookieGet }),
}))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  },
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  // Like Next.js: control-flow errors pass through, others stay with the caller.
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith('NEXT_')) throw error
  },
}))

import { GET } from '@/app/(frontend)/api/preview/route'
import { POST } from '@/app/(frontend)/api/preview/exit/route'
import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { editorPath, formatPreviewItem, parsePreviewItem } from '@/lib/preview-item'
import { isPreviewing } from '@/lib/preview'

const admin = { id: 1, email: 'admin@example.test' }
const request = (query: string) => new NextRequest(`http://localhost:3000/api/preview?${query}`)

beforeEach(() => {
  for (const fn of [
    m.auth,
    m.findByID,
    m.find,
    m.enable,
    m.disable,
    m.cookieSet,
    m.cookieDelete,
    m.cookieGet,
  ]) {
    fn.mockReset()
  }
  m.isEnabled.value = false
  m.auth.mockResolvedValue({ user: admin })
  m.find.mockResolvedValue({ docs: [] })
})

describe('preview item (CMS-F10)', () => {
  it('should build the Preview button address from the collection and the id', () => {
    expect(Pages.admin?.preview?.({ id: 12 }, {} as never)).toBe(
      '/api/preview?collection=pages&id=12',
    )
    expect(Posts.admin?.preview?.({ id: 7 }, {} as never)).toBe(
      '/api/preview?collection=posts&id=7',
    )
  })

  it('should show no Preview button for a document that is not saved yet', () => {
    expect(Pages.admin?.preview?.({}, {} as never)).toBeNull()
    expect(Posts.admin?.preview?.({}, {} as never)).toBeNull()
  })

  it('should read back an item it wrote and point to its editor (S05-AC03)', () => {
    const item = { collection: 'posts' as const, id: '7' }

    expect(parsePreviewItem(formatPreviewItem(item))).toEqual(item)
    expect(editorPath(item)).toBe('/admin/collections/posts/7')
  })

  it.each([undefined, '', 'pages', 'users:1', 'pages:abc', 'pages:1/../x'])(
    'should ignore a cookie that is not a preview item (%s)',
    (value) => {
      expect(parsePreviewItem(value)).toBeNull()
    },
  )
})

describe('open preview (CMS-F10-S01)', () => {
  it('should send a visitor without a session to Sign In and back (R4, E2)', async () => {
    m.auth.mockResolvedValue({ user: null })

    await expect(GET(request('collection=pages&id=3'))).rejects.toThrow(
      `NEXT_REDIRECT /admin/login?redirect=${encodeURIComponent('/api/preview?collection=pages&id=3')}`,
    )
    expect(m.enable).not.toHaveBeenCalled()
    expect(m.findByID).not.toHaveBeenCalled()
  })

  it.each(['', 'collection=users&id=1', 'collection=pages&id=abc', 'id=1'])(
    'should answer 400 for an invalid request (%s)',
    async (query) => {
      const response = await GET(request(query))

      expect(response.status).toBe(400)
      expect(m.enable).not.toHaveBeenCalled()
    },
  )

  it('should show the not-found page when the item was deleted (S06-AC02)', async () => {
    m.findByID.mockRejectedValue(new m.NotFound())

    await expect(GET(request('collection=pages&id=3'))).rejects.toThrow('NEXT_NOT_FOUND')
    expect(m.enable).not.toHaveBeenCalled()
  })

  it('should answer 500 with a short message and no stack trace on an unexpected error (S06-AC04)', async () => {
    m.findByID.mockRejectedValue(new Error('connection to postgres://user:secret@host failed'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await GET(request('collection=pages&id=3'))
    const body = await response.text()

    expect(response.status).toBe(500)
    expect(body).toBe('The preview is not available. Please try again.')
    expect(body).not.toMatch(/postgres|secret|\sat\s/)
    expect(m.enable).not.toHaveBeenCalled()
    // The log names the error only, because its message may carry values from the database.
    expect(log).toHaveBeenCalledWith('[preview] failed: Error')
    log.mockRestore()
  })

  it.each([
    ['pages', 'about', '/about'],
    ['pages', 'home', '/'],
    ['posts', 'a-clearer-plan', '/blog/a-clearer-plan'],
  ])('should open the saved draft of a %s item %s at %s (AC01)', async (collection, slug, path) => {
    m.findByID.mockResolvedValue({ slug })

    await expect(GET(request(`collection=${collection}&id=3`))).rejects.toThrow(
      `NEXT_REDIRECT ${path}`,
    )

    expect(m.enable).toHaveBeenCalledOnce()
    expect(m.cookieSet).toHaveBeenCalledWith(
      'preview-item',
      `${collection}:3`,
      expect.objectContaining({ httpOnly: true, path: '/' }),
    )
    expect(m.findByID).toHaveBeenCalledWith(
      expect.objectContaining({
        collection,
        id: 3,
        draft: true,
        user: admin,
        overrideAccess: false,
      }),
    )
  })
})

describe('close preview (CMS-F10-S05)', () => {
  const exit = () =>
    POST(new NextRequest('http://localhost:3000/api/preview/exit', { method: 'POST' }))

  it('should turn Draft Mode off and return to the editor of the same item (AC01, AC03)', async () => {
    m.cookieGet.mockReturnValue({ value: 'posts:7' })

    const response = await exit()

    expect(m.disable).toHaveBeenCalledOnce()
    expect(m.cookieDelete).toHaveBeenCalledWith('preview-item')
    expect(response.status).toBe(303)
    expect(new URL(response.headers.get('location') ?? '').pathname).toBe(
      '/admin/collections/posts/7',
    )
  })

  it('should return to the admin when the item is unknown', async () => {
    m.cookieGet.mockReturnValue({ value: 'users:1' })

    const response = await exit()

    expect(new URL(response.headers.get('location') ?? '').pathname).toBe('/admin')
  })
})

describe('preview state (CMS-F10 R4, E1)', () => {
  it('should not check the session for a normal visitor', async () => {
    expect(await isPreviewing()).toBe(false)
    expect(m.auth).not.toHaveBeenCalled()
  })

  it('should send to Sign In when the Draft Mode cookie outlives the session (E1)', async () => {
    m.isEnabled.value = true
    m.auth.mockResolvedValue({ user: null })

    await expect(isPreviewing()).rejects.toThrow('NEXT_REDIRECT /admin/login')
  })

  it('should preview for a signed-in administrator', async () => {
    m.isEnabled.value = true

    expect(await isPreviewing()).toBe(true)
  })
})

describe('lookups while previewing (AC02)', () => {
  it('should read the last saved draft of a page and not filter by published state', async () => {
    vi.resetModules()
    m.isEnabled.value = true
    m.find.mockResolvedValue({ docs: [{ title: 'Draft title' }] })
    const { findPublishedPage: lookup } = await import('@/lib/published-pages')

    const page = await lookup('about')

    expect(page).toEqual({ title: 'Draft title' })
    expect(m.find).toHaveBeenCalledWith(
      expect.objectContaining({ draft: true, where: { slug: { equals: 'about' } } }),
    )
  })

  it('should read the last saved draft of a post', async () => {
    vi.resetModules()
    m.isEnabled.value = true
    m.find.mockResolvedValue({ docs: [{ title: 'Draft post', featuredImage: null }] })
    const { findPublishedPost: lookup } = await import('@/lib/published-posts')

    await lookup('plan')

    expect(m.find).toHaveBeenCalledWith(
      expect.objectContaining({ draft: true, where: { slug: { equals: 'plan' } } }),
    )
  })

  it('should keep asking for published content only when nobody previews (S02-AC03)', async () => {
    vi.resetModules()
    const pages = await import('@/lib/published-pages')
    const posts = await import('@/lib/published-posts')

    await pages.findPublishedPage('about')
    await posts.findPublishedPost('plan')

    for (const call of m.find.mock.calls) {
      expect(call[0]).toMatchObject({
        draft: false,
        where: { _status: { equals: 'published' } },
      })
    }
  })
})
