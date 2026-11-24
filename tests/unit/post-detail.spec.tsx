import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PostDetail } from '@/components/PostDetail'
import { formatShortDate } from '@/lib/format-date'

const text = (value: string, format = 0) => ({
  type: 'text',
  version: 1,
  text: value,
  format,
  mode: 'normal',
  style: '',
  detail: 0,
})
const block = (type: string, children: unknown[], extra: Record<string, unknown> = {}) => ({
  type,
  version: 1,
  format: '',
  indent: 0,
  direction: 'ltr',
  children,
  ...extra,
})
const paragraph = (value: string, extra: Record<string, unknown> = {}) =>
  block('paragraph', [text(value)], extra)
const link = (url: string, label: string) => ({
  type: 'link',
  version: 3,
  id: 'l1',
  fields: { linkType: 'custom', url, newTab: false },
  format: '',
  indent: 0,
  direction: 'ltr',
  children: [text(label)],
})
const doc = (...children: unknown[]) =>
  ({
    root: { type: 'root', version: 1, format: '', indent: 0, direction: 'ltr', children },
  }) as never

const photo = {
  id: 1,
  alt: 'Two advisers at a table',
  url: '/media/a.png',
  width: 1200,
  height: 800,
  mimeType: 'image/png',
}

const post = (over: Record<string, unknown> = {}) =>
  ({
    id: 1,
    title: 'A clearer plan',
    publishedAt: '2026-10-21T00:00:00.000Z',
    author: 'Alex Morgan',
    featuredImage: null,
    content: doc(paragraph('First paragraph.'), paragraph('Second paragraph.')),
    ...over,
  }) as never

const renderPost = (over: Record<string, unknown> = {}) => render(<PostDetail post={post(over)} />)

describe('Short date (PUB-F05-S03-AC02)', () => {
  it.each([
    ['2026-10-21T00:00:00.000Z', '21 Oct 2026'],
    ['2026-09-05T12:00:00.000Z', '5 Sep 2026'],
    ['2026-03-01T23:30:00.000Z', '1 Mar 2026'],
    ['2026-12-31T23:59:59.000Z', '31 Dec 2026'],
    ['2027-01-01T00:00:00.000Z', '1 Jan 2027'],
  ])('should show %s as "%s"', (value, expected) => {
    expect(formatShortDate(value)).toBe(expected)
  })
})

describe('Post title and content (PUB-F05-S01)', () => {
  it('should show the title as the only h1 (AC01)', () => {
    renderPost()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'A clearer plan' })).toBeTruthy()
  })

  it('should show the full content (AC02)', () => {
    renderPost()

    expect(screen.getByText('First paragraph.')).toBeTruthy()
    expect(screen.getByText('Second paragraph.')).toBeTruthy()
  })

  it('should show the formatting as it was written (AC03)', () => {
    const { container } = renderPost({
      content: doc(
        block('heading', [text('A heading')], { tag: 'h2' }),
        block('paragraph', [
          text('Bold', 1),
          text(' and '),
          text('italic', 2),
          text(' and '),
          text('code', 16),
        ]),
        block(
          'list',
          [
            block('listitem', [text('One')], { value: 1 }),
            block('listitem', [text('Two')], { value: 2 }),
          ],
          { listType: 'bullet', tag: 'ul', start: 1 },
        ),
        block('list', [block('listitem', [text('Step')], { value: 1 })], {
          listType: 'number',
          tag: 'ol',
          start: 1,
        }),
        block('quote', [text('A quote')]),
        block('horizontalrule', []),
      ),
    })

    expect(screen.getByRole('heading', { level: 2, name: 'A heading' })).toBeTruthy()
    expect(screen.getByText('Bold').tagName).toBe('STRONG')
    expect(screen.getByText('italic').tagName).toBe('EM')
    expect(screen.getByText('code').tagName).toBe('CODE')
    expect(container.querySelectorAll('ul li')).toHaveLength(2)
    expect(container.querySelectorAll('ol li')).toHaveLength(1)
    expect(container.querySelector('blockquote')?.textContent).toBe('A quote')
    expect(container.querySelector('hr')).toBeTruthy()
  })

  it('should keep the alignment and the indent of a paragraph', () => {
    renderPost({
      content: doc(
        paragraph('Centered', { format: 'center' }),
        paragraph('Indented', { indent: 2 }),
      ),
    })

    expect(screen.getByText('Centered').className).toContain('text-center')
    expect(screen.getByText('Indented').style.marginInlineStart).toBe('5rem')
  })

  it('should show a heading saved as h1 as an h2, so the title stays the only h1', () => {
    renderPost({ content: doc(block('heading', [text('Old title')], { tag: 'h1' })) })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: 'Old title' })).toBeTruthy()
  })

  it('should keep a safe link and show only the text of an unsafe one', () => {
    const { container } = renderPost({
      content: doc(
        block('paragraph', [
          link('https://example.com/a', 'Safe'),
          text(' '),
          link('javascript:alert(1)', 'Unsafe'),
        ]),
      ),
    })

    const hrefs = [...container.querySelectorAll('article a')]
      .map((a) => a.getAttribute('href'))
      .filter((href) => href !== '/blog')
    expect(hrefs).toEqual(['https://example.com/a'])
    expect(screen.getByText(/Unsafe/)).toBeTruthy()
  })

  it('should show nothing for a node the page cannot show, not "unknown node"', () => {
    renderPost({
      content: doc(paragraph('Before'), {
        type: 'relationship',
        version: 2,
        relationTo: 'posts',
        value: 7,
      }),
    })

    expect(screen.queryByText(/unknown node/i)).toBeNull()
    expect(screen.getByText('Before')).toBeTruthy()
  })

  it('should show an image in the content with its alt text and a file as a link', () => {
    const { container } = renderPost({
      content: doc(
        { type: 'upload', version: 3, id: 'u1', relationTo: 'media', value: photo, fields: null },
        {
          type: 'upload',
          version: 3,
          id: 'u2',
          relationTo: 'media',
          value: {
            id: 2,
            alt: 'Guide',
            url: '/media/guide.pdf',
            filename: 'guide.pdf',
            mimeType: 'application/pdf',
          },
          fields: null,
        },
      ),
    })

    expect(screen.getByAltText('Two advisers at a table')).toBeTruthy()
    expect(container.querySelector('a[href="/media/guide.pdf"]')?.textContent).toBe('guide.pdf')
  })
})

describe('Featured image (PUB-F05-S02)', () => {
  it('should show the image with its alt text (AC01)', () => {
    renderPost({ featuredImage: photo })

    expect(screen.getByAltText('Two advisers at a table')).toBeTruthy()
  })

  it('should show no image area when the post has no image, and keep the content (AC02, AC04)', () => {
    const { container } = renderPost()

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('header')?.textContent).toContain('A clearer plan')
    expect(screen.getByText('First paragraph.')).toBeTruthy()
  })

  it('should show no image area when the image file is incomplete', () => {
    const { container } = renderPost({ featuredImage: { id: 9, alt: 'x', url: null } })

    expect(container.querySelector('img')).toBeNull()
  })

  it('should give the same content column with and without an image (AC03, AC04)', () => {
    const withImage = renderPost({ featuredImage: photo })
    const columnWith = withImage.container.querySelector('article > div')?.className
    withImage.unmount()
    const without = renderPost()

    expect(without.container.querySelector('article > div')?.className).toBe(columnWith)
  })
})

describe('Date and author (PUB-F05-S03)', () => {
  it('should show the date as "21 Oct 2026" (AC01, AC02)', () => {
    renderPost()

    const time = screen.getByText('21 Oct 2026')
    expect(time.tagName).toBe('TIME')
    expect(time.getAttribute('datetime')).toBe('2026-10-21T00:00:00.000Z')
  })

  it('should show the author after the date, with a separator (AC03)', () => {
    renderPost()

    expect(screen.getByText('By Alex Morgan')).toBeTruthy()
    expect(screen.getByText('/')).toBeTruthy()
  })

  it('should show no author and no separator when the post has none (AC04)', () => {
    renderPost({ author: null })

    expect(screen.queryByText(/^By /)).toBeNull()
    expect(screen.queryByText('/')).toBeNull()
    expect(screen.getByText('21 Oct 2026')).toBeTruthy()
  })

  it('should show no meta line when the post has neither a date nor an author', () => {
    const { container } = renderPost({ publishedAt: null, author: null })

    expect(container.querySelector('header p')).toBeNull()
  })
})

describe('Back to the Blog (PUB-F05-S06)', () => {
  it('should link back to the Blog above the title and under the post (AC01, AC03)', () => {
    const { container } = renderPost()

    const links = within(container).getAllByRole('link', { name: /Back to blog/ })
    expect(links).toHaveLength(2)
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/blog', '/blog'])
  })
})
