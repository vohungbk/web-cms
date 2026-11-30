import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ErrorPage from '@/app/(frontend)/error'
import { BlockRenderer } from '@/components/BlockRenderer'
import { PageLoading } from '@/components/PageLoading'
import { keepCompleteEntries, missingField } from '@/lib/blocks'

vi.mock('@/lib/services', () => ({ findAllServices: vi.fn(), findFeaturedServices: vi.fn() }))
vi.mock('@/lib/published-posts', () => ({ findPublishedPosts: vi.fn() }))
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn() }))

const hero = (id: string, extra: Record<string, unknown> = {}) =>
  ({ id, blockType: 'hero', heading: `Hero ${id}`, ...extra }) as never
const cta = (id: string, extra: Record<string, unknown> = {}) =>
  ({
    id,
    blockType: 'cta',
    heading: 'Join',
    buttonLabel: 'Go',
    buttonLink: '/contact',
    ...extra,
  }) as never
const imageWithText = (id: string, extra: Record<string, unknown> = {}) =>
  ({
    id,
    blockType: 'imageWithText',
    image: null,
    text: 'Story',
    imagePosition: 'left',
    ...extra,
  }) as never

const types = (container: HTMLElement) =>
  [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

describe('missing block data (PUB-F08-S12-AC02)', () => {
  it.each([
    ['a hero without a heading', { blockType: 'hero' }, 'heading'],
    ['a hero with a blank heading', { blockType: 'hero', heading: '   ' }, 'heading'],
    ['an image with text without text', { blockType: 'imageWithText' }, 'text'],
    ['a cta without a label', { blockType: 'cta', heading: 'a', buttonLink: '/x' }, 'buttonLabel'],
    ['a cta without a link', { blockType: 'cta', heading: 'a', buttonLabel: 'b' }, 'buttonLink'],
  ])('should report the missing field of %s', (_name, block, field) => {
    expect(missingField(block)).toBe(field)
  })

  it('should report nothing for a block that has all its data', () => {
    expect(missingField({ blockType: 'hero', heading: 'Hi' })).toBeNull()
    expect(missingField({ blockType: 'servicesList' })).toBeNull()
  })

  it('should keep only the testimonial entries that have a quote and a name', () => {
    const entries = [
      { quote: 'Great', name: 'Ann' },
      { quote: '', name: 'Bob' },
      { quote: 'Fine', name: null },
    ]
    expect(keepCompleteEntries(entries)).toEqual([{ quote: 'Great', name: 'Ann' }])
    expect(keepCompleteEntries(null)).toEqual([])
  })
})

describe('skipping invalid blocks (PUB-F08-S12-AC01, AC02, AC05)', () => {
  let warn: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => warn.mockRestore())

  it('should skip a block of an unknown type and keep the others', () => {
    const { container } = render(
      <BlockRenderer blocks={[hero('1'), { id: '2', blockType: 'gallery' } as never, cta('3')]} />,
    )
    expect(types(container)).toEqual(['hero', 'cta'])
  })

  it.each([
    ['hero', hero('2', { heading: undefined })],
    ['imageWithText', imageWithText('2', { text: '' })],
    ['cta', cta('2', { buttonLink: null })],
  ])('should skip a %s block with missing data and keep the others', (_type, bad) => {
    const { container } = render(<BlockRenderer blocks={[hero('1'), bad, cta('3')]} />)
    expect(types(container)).toEqual(['hero', 'cta'])
  })

  it('should hide a testimonials block whose entries are all incomplete', () => {
    const block = {
      id: '2',
      blockType: 'testimonials',
      entries: [{ id: 'a', quote: '', name: 'Ann' }],
    } as never
    const { container } = render(<BlockRenderer blocks={[block, cta('3')]} />)
    expect(types(container)).toEqual(['cta'])
  })

  it('should show a hero whose image was deleted, without the image (PUB-F08-S12-AC04)', () => {
    const { container } = render(<BlockRenderer blocks={[hero('1', { image: null })]} />)
    expect(types(container)).toEqual(['hero'])
    expect(container.querySelector('img')).toBeNull()
  })
})

describe('server log of a skipped block (PUB-F08-S12-AC03)', () => {
  let warn: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => warn.mockRestore())

  it('should log the type, id, page and reason of a block with missing data', () => {
    render(<BlockRenderer pageSlug="about" blocks={[hero('b1', { heading: '' })]} />)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('type=hero id=b1 page=about: missing heading')
  })

  it('should log a block of an unknown type', () => {
    render(
      <BlockRenderer pageSlug="about" blocks={[{ id: 'g1', blockType: 'gallery' } as never]} />,
    )
    expect(warn.mock.calls[0][0]).toContain('type=gallery id=g1 page=about: unknown type')
  })

  it('should not log the content of the block', () => {
    render(
      <BlockRenderer blocks={[cta('c1', { heading: 'Secret heading text', buttonLink: '' })]} />,
    )
    expect(warn.mock.calls[0][0]).not.toContain('Secret heading text')
  })

  it('should not log for a valid block or an empty rich text block', () => {
    const empty = {
      id: 'r',
      blockType: 'richText',
      content: { root: { type: 'root', children: [{ type: 'paragraph', children: [] }] } },
    } as never
    render(<BlockRenderer blocks={[hero('1'), empty]} />)
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('page states (PUB-F08-S14-AC01, AC02, AC03)', () => {
  it('should render nothing for a page with no blocks', () => {
    const { container } = render(<BlockRenderer blocks={[]} />)
    expect(container.innerHTML).toBe('')
  })

  it('should show a loading placeholder that is announced as busy', () => {
    render(<PageLoading />)
    const status = screen.getByRole('status')
    expect(status.getAttribute('aria-busy')).toBe('true')
    expect(status.textContent).toContain('Loading')
  })

  it('should show a friendly error without the error details', () => {
    const error = new Error('connection string leaked')
    render(<ErrorPage error={error} retry={() => {}} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Something didn’t go as planned.',
    )
    expect(document.body.textContent).not.toContain('connection string leaked')
    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/')
  })

  it('should try again when the visitor clicks Try again', () => {
    const retry = vi.fn()
    render(<ErrorPage error={new Error('x')} retry={retry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
