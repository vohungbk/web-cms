import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BlockRenderer,
  ContactDetails,
  FEATURED_POSTS_COUNT,
  FeaturedPosts,
  ServicesList,
} from '@/components/BlockRenderer'
import { findPublishedPosts } from '@/lib/published-posts'
import { findAllServices, findFeaturedServices } from '@/lib/services'
import { getSiteSettings } from '@/lib/site-settings'

// The data helpers read the database. Their queries are covered by the end-to-end specs.
vi.mock('@/lib/services', () => ({ findAllServices: vi.fn(), findFeaturedServices: vi.fn() }))
vi.mock('@/lib/published-posts', () => ({ findPublishedPosts: vi.fn() }))
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn() }))

const text = (value: string) => ({
  root: {
    type: 'root',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: 'ltr' as const,
    children: [
      {
        type: 'paragraph',
        version: 1,
        children: [{ type: 'text', version: 1, text: value, format: 0, mode: 'normal', style: '' }],
      },
    ],
  },
})
const hero = (id: string) => ({ id, blockType: 'hero' as const, heading: 'Heading' })
const richText = (id: string) => ({
  id,
  blockType: 'richText' as const,
  content: text('Body'),
})
const cta = (id: string) => ({
  id,
  blockType: 'cta' as const,
  heading: 'Join us',
  buttonLabel: 'Contact',
  buttonLink: '/contact',
})
const media = (url: string | null = '/media/a.png') =>
  ({ id: 1, alt: 'A cat', url, width: 100, height: 80, updatedAt: '', createdAt: '' }) as never

const types = (container: HTMLElement) =>
  [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

describe('block renderer (CMS-F03-S03-AC03)', () => {
  it('should render the blocks in the stored order', () => {
    const { container } = render(<BlockRenderer blocks={[cta('1'), hero('2'), richText('3')]} />)
    expect(types(container)).toEqual(['cta', 'hero', 'richText'])
  })

  it('should skip a block of a removed type and keep the rest (CMS-F03-S11-AC02)', () => {
    const { container } = render(
      <BlockRenderer blocks={[hero('1'), { id: '2', blockType: 'gallery' } as never, cta('3')]} />,
    )
    expect(types(container)).toEqual(['hero', 'cta'])
  })

  it('should render nothing for a page with no blocks', () => {
    const { container } = render(<BlockRenderer blocks={null} />)
    expect(container.querySelectorAll('section')).toHaveLength(0)
  })
})

describe('hero block (CMS-F03-S04-AC01)', () => {
  it('should show the heading, subheading, image and button', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          {
            id: '1',
            blockType: 'hero',
            heading: 'Welcome',
            subheading: 'Sub',
            image: media(),
            buttonLabel: 'Contact',
            buttonLink: '/contact',
          },
        ]}
      />,
    )
    expect(container.querySelector('h2')?.textContent).toBe('Welcome')
    expect(container.textContent).toContain('Sub')
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('A cat')
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/contact')
  })

  it('should leave out the subheading, image and button when they are empty', () => {
    const { container } = render(<BlockRenderer blocks={[hero('1')]} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('a')).toBeNull()
  })

  it('should not make a link of an unsafe button address', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[{ ...hero('1'), buttonLabel: 'Go', buttonLink: 'javascript:alert(1)' }]}
      />,
    )
    expect(container.querySelector('a')).toBeNull()
  })
})

describe('hero block design (PUB-F08-S01-AC03)', () => {
  const full = {
    id: '1',
    blockType: 'hero' as const,
    heading: 'Welcome',
    subheading: 'Sub',
    image: media(),
    buttonLabel: 'Contact',
    buttonLink: '/contact',
  }

  it('should keep the heading an h2 because the page title is the only h1', () => {
    const { container } = render(<BlockRenderer blocks={[full]} />)
    expect(container.querySelector('h1')).toBeNull()
    expect(container.querySelector('h2')?.textContent).toBe('Welcome')
  })

  it('should show the button as a primary button of at least 44 px', () => {
    const { container } = render(<BlockRenderer blocks={[full]} />)
    const classes = container.querySelector('a')?.className ?? ''
    expect(classes).toContain('bg-primary-600')
    expect(classes).toContain('min-h-11')
  })

  it.each([
    ['there is an image', full, true],
    ['there is no image', { ...full, image: null }, false],
  ])('should use two columns on desktop only when %s', (_name, block, twoColumns) => {
    const { container } = render(<BlockRenderer blocks={[block]} />)
    expect(container.querySelector('section > div')?.className.includes('grid-cols-2')).toBe(
      twoColumns,
    )
    expect(container.textContent).toContain('Welcome')
  })
})

describe('rich text block (CMS-F03-S04-AC02)', () => {
  it('should show the formatted text', () => {
    const { container } = render(<BlockRenderer blocks={[richText('1')]} />)
    expect(container.querySelector('p')?.textContent).toBe('Body')
  })
})

describe('empty rich text block (PUB-F08-S02-AC03)', () => {
  const block = (content: unknown) => ({
    id: 'e',
    blockType: 'richText' as const,
    content: content as never,
  })

  it.each([
    ['an empty paragraph', text('')],
    ['only spaces', text('   ')],
    ['no content at all', null],
  ])('should leave no blank area for a block with %s', (_name, content) => {
    const { container } = render(<BlockRenderer blocks={[block(content), cta('2')]} />)
    expect(types(container)).toEqual(['cta'])
  })

  it('should keep a block that has text', () => {
    const { container } = render(<BlockRenderer blocks={[block(text('Hello'))]} />)
    expect(types(container)).toEqual(['richText'])
  })
})

describe('image with text block (CMS-F03-S05-AC04, AC05)', () => {
  const block = (image: unknown, imagePosition: 'left' | 'right' = 'left') => ({
    id: '1',
    blockType: 'imageWithText' as const,
    image: image as never,
    heading: 'About',
    text: 'Our story',
    imagePosition,
  })

  it('should show the image, the optional heading and the text', () => {
    const { container } = render(<BlockRenderer blocks={[block(media())]} />)
    expect(container.querySelector('img')).not.toBeNull()
    expect(container.querySelector('h2')?.textContent).toBe('About')
    expect(container.textContent).toContain('Our story')
  })

  it('should omit the image when the file was deleted', () => {
    const { container } = render(<BlockRenderer blocks={[block(null)]} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('Our story')
  })

  it('should omit the image when it has no file', () => {
    const { container } = render(<BlockRenderer blocks={[block(media(null))]} />)
    expect(container.querySelector('img')).toBeNull()
  })

  it.each(['left', 'right'] as const)('should keep the image position %s', (position) => {
    const { container } = render(<BlockRenderer blocks={[block(media(), position)]} />)
    expect(
      container.querySelector('[data-image-position]')?.getAttribute('data-image-position'),
    ).toBe(position)
  })
})

const service = (id: number, title: string) => ({
  id,
  title,
  slug: title,
  summary: `${title} summary`,
  image: null,
  isFeatured: false,
  updatedAt: '',
  createdAt: '',
})
const post = (id: number, title: string) => ({
  id,
  title,
  slug: title.toLowerCase(),
  excerpt: `${title} excerpt`,
  publishedAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '',
})

describe('services list block (CMS-F03-S06-AC01, AC03, AC04)', () => {
  beforeEach(() => {
    vi.mocked(findAllServices)
      .mockReset()
      .mockResolvedValue([service(1, 'Alpha'), service(2, 'Beta')])
    vi.mocked(findFeaturedServices)
      .mockReset()
      .mockResolvedValue([service(2, 'Beta')])
  })

  const block = (mode: 'all' | 'featured', heading?: string) => ({
    id: '1',
    blockType: 'servicesList' as const,
    mode,
    heading,
  })

  it('should show all services in all mode', async () => {
    const { container } = render(await ServicesList({ block: block('all') }))
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      'Alpha',
      'Beta',
    ])
    expect(findFeaturedServices).not.toHaveBeenCalled()
  })

  it('should show only featured services in featured mode', async () => {
    const { container } = render(await ServicesList({ block: block('featured') }))
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['Beta'])
  })

  it('should show the heading when it is set and omit it when empty', async () => {
    const withHeading = render(await ServicesList({ block: block('all', 'Our services') }))
    expect(withHeading.container.querySelector('h2')?.textContent).toBe('Our services')
    const without = render(await ServicesList({ block: block('all') }))
    expect(without.container.querySelectorAll('h2')).toHaveLength(2)
    expect(without.container.querySelector('h3')).toBeNull()
  })

  it.each(['all', 'featured'] as const)(
    'should hide the whole block, heading included, when there are no services in mode %s (PUB-F08-S04-AC03)',
    async (mode) => {
      vi.mocked(findAllServices).mockResolvedValue([])
      vi.mocked(findFeaturedServices).mockResolvedValue([])
      const { container } = render(await ServicesList({ block: block(mode, 'Our services') }))
      expect(container.innerHTML).toBe('')
    },
  )

  it('should show each service as a card in its own section (PUB-F08-S04-AC01)', async () => {
    const { container } = render(await ServicesList({ block: block('all', 'Our services') }))
    expect(container.querySelector('section')?.dataset.blockType).toBe('servicesList')
    expect(container.querySelectorAll('[data-testid="services-list-item"]')).toHaveLength(2)
    expect(container.querySelector('ul')?.className).toContain('desktop:grid-cols-3')
  })

  it('should show the service image in the icon tile as decorative and leave it out when missing (PUB-F10-S07-AC02)', async () => {
    vi.mocked(findAllServices).mockResolvedValue([
      { ...service(1, 'Alpha'), image: media() },
      service(2, 'Beta'),
    ])
    const { container } = render(await ServicesList({ block: block('all') }))
    const [first, second] = [...container.querySelectorAll('li')]
    expect(first.querySelector('img')?.getAttribute('alt')).toBe('')
    expect(second.querySelector('img')).toBeNull()
  })
})

describe('featured posts block (CMS-F03-S06-AC02, AC03, AC05)', () => {
  const block = (heading?: string) => ({ id: '1', blockType: 'featuredPosts' as const, heading })

  beforeEach(() => {
    vi.mocked(findPublishedPosts)
      .mockReset()
      .mockResolvedValue([post(1, 'One'), post(2, 'Two'), post(3, 'Three')])
  })

  it('should ask for the latest 3 published posts', async () => {
    render(await FeaturedPosts({ block: block() }))
    expect(FEATURED_POSTS_COUNT).toBe(3)
    expect(findPublishedPosts).toHaveBeenCalledWith(3)
  })

  it('should link each post to its blog page', async () => {
    const { container } = render(await FeaturedPosts({ block: block('News') }))
    expect(container.querySelector('h2')?.textContent).toBe('News')
    expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/blog/one',
      '/blog/two',
      '/blog/three',
    ])
  })

  it('should omit the heading when it is empty', async () => {
    const { container } = render(await FeaturedPosts({ block: block() }))
    expect(container.querySelectorAll('h2')).toHaveLength(3)
    expect(container.querySelector('h3')).toBeNull()
  })

  it('should hide the whole block, heading included, when there are no published posts (PUB-F08-S05-AC03)', async () => {
    vi.mocked(findPublishedPosts).mockResolvedValue([])
    const { container } = render(await FeaturedPosts({ block: block('News') }))
    expect(container.innerHTML).toBe('')
  })

  it('should show the block in its own section (PUB-F08-S05-AC01)', async () => {
    const { container } = render(await FeaturedPosts({ block: block() }))
    expect(container.querySelector('section')?.dataset.blockType).toBe('featuredPosts')
  })
})

describe('call to action block (CMS-F03-S07-AC05)', () => {
  it('should show a button that goes to the destination', () => {
    const { container } = render(<BlockRenderer blocks={[cta('1')]} />)
    expect(container.querySelector('h2')?.textContent).toBe('Join us')
    const link = container.querySelector('a')
    expect(link?.getAttribute('href')).toBe('/contact')
    expect(link?.textContent).toBe('Contact')
  })

  it('should show the optional text', () => {
    const { container } = render(<BlockRenderer blocks={[{ ...cta('1'), text: 'Talk to us' }]} />)
    expect(container.textContent).toContain('Talk to us')
  })

  it.each(['javascript:alert(1)', 'data:text/html,x'])(
    'should not make a link of the unsafe destination %j',
    (buttonLink) => {
      const { container } = render(<BlockRenderer blocks={[{ ...cta('1'), buttonLink }]} />)
      expect(container.querySelector('a')).toBeNull()
    },
  )
})

describe('testimonials block (CMS-F03-S08-AC02, AC03)', () => {
  const block = (
    entries: Array<{ id: string; quote: string; name: string; roleOrCompany?: string }>,
  ) => ({
    id: '1',
    blockType: 'testimonials' as const,
    entries,
  })

  it('should show each quote and name, with the role or company when set', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          block([
            { id: 'a', quote: 'Great', name: 'Ann', roleOrCompany: 'Acme' },
            { id: 'b', quote: 'Fine', name: 'Bob' },
          ]),
        ]}
      />,
    )
    expect([...container.querySelectorAll('blockquote')].map((q) => q.textContent)).toEqual([
      'Great',
      'Fine',
    ])
    expect(container.textContent).toContain('Ann')
    expect(container.textContent).toContain('Acme')
    expect(container.querySelectorAll('li')).toHaveLength(2)
  })

  it.each([[[]], [undefined]])(
    'should hide the block when it has no entries (PUB-F08-S07-AC03)',
    (entries) => {
      const empty = { ...block([]), entries: entries as never }
      const { container } = render(<BlockRenderer blocks={[empty, cta('2')]} />)
      expect(types(container)).toEqual(['cta'])
    },
  )
})

describe('contact details block (CMS-F03-S09-AC02, AC03)', () => {
  const settings = (contactEmail: string | null, contactPhone: string | null) =>
    vi.mocked(getSiteSettings).mockResolvedValue({ contactEmail, contactPhone } as never)

  it('should show the email and phone from Site Settings', async () => {
    settings('hi@example.com', '+84 90 123 4567')
    const { container } = render(await ContactDetails())
    expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      'mailto:hi@example.com',
      'tel:+84901234567',
    ])
  })

  it('should show the values in the contact details section (PUB-F08-S08-AC01)', async () => {
    settings('hi@example.com', '+84 90 123 4567')
    const { container } = render(await ContactDetails())
    expect(container.querySelector('section')?.dataset.blockType).toBe('contactDetails')
  })

  it('should show only the value that is set', async () => {
    settings('hi@example.com', null)
    const { container } = render(await ContactDetails())
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  it('should show nothing when Site Settings has no contact values', async () => {
    settings(null, null)
    const { container } = render(<>{await ContactDetails()}</>)
    expect(container.innerHTML).toBe('')
  })
})

describe('headings in rich text (PUB-F10-S05-AC02)', () => {
  const heading = (tag: string, value: string) => ({
    type: 'heading',
    tag,
    version: 1,
    children: [{ type: 'text', version: 1, text: value, format: 0, mode: 'normal', style: '' }],
  })
  const withHeadings = (...nodes: unknown[]) => ({
    id: 'r',
    blockType: 'richText' as const,
    content: {
      root: {
        type: 'root',
        version: 1,
        format: '' as const,
        indent: 0,
        direction: 'ltr' as const,
        children: nodes,
      },
    },
  })

  it('should show a saved H1 as an h2 so the page keeps one h1', () => {
    const { container } = render(
      <BlockRenderer blocks={[withHeadings(heading('h1', 'Old title')) as never]} />,
    )

    expect(container.querySelector('h1')).toBeNull()
    expect(container.querySelector('h2')?.textContent).toBe('Old title')
  })

  it.each(['h2', 'h3', 'h4'])('should keep an %s as it is', (tag) => {
    const { container } = render(
      <BlockRenderer blocks={[withHeadings(heading(tag, 'Section')) as never]} />,
    )

    expect(container.querySelector(tag)?.textContent).toBe('Section')
  })
})

describe('Home page blocks (PUB-F01-S01, S02, S05)', () => {
  const homeHero = {
    id: 'h',
    blockType: 'hero' as const,
    heading: 'Clear thinking',
    subheading: 'Expert advice',
    image: media(),
    buttonLabel: 'Contact us',
    buttonLink: '/contact',
  }

  it('should make the hero heading the h1 on the Home page (AC01)', () => {
    const { container } = render(<BlockRenderer blocks={[homeHero]} home />)
    expect(container.querySelector('h1')?.textContent).toBe('Clear thinking')
    expect(container.querySelector('h2')).toBeNull()
  })

  it('should keep the hero heading an h2 on other pages', () => {
    const { container } = render(<BlockRenderer blocks={[homeHero]} />)
    expect(container.querySelector('h1')).toBeNull()
    expect(container.querySelector('h2')?.textContent).toBe('Clear thinking')
  })

  it('should show the hero content set in the CMS (AC02)', () => {
    const { container } = render(<BlockRenderer blocks={[homeHero]} home />)
    expect(container.textContent).toContain('Expert advice')
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('A cat')
  })

  it('should show the call to action with its configured label and destination (S05 AC01, AC02)', () => {
    const { container } = render(<BlockRenderer blocks={[homeHero]} home />)
    const link = container.querySelector('a')
    expect(link?.textContent).toBe('Contact us')
    expect(link?.getAttribute('href')).toBe('/contact')
  })

  it('should leave out the call to action when its link is not safe', () => {
    const { container } = render(
      <BlockRenderer blocks={[{ ...homeHero, buttonLink: 'javascript:alert(1)' }]} home />,
    )
    expect(container.querySelector('a')).toBeNull()
  })

  it('should show the hero first and the introduction below it (S02 AC01)', () => {
    const { container } = render(<BlockRenderer blocks={[homeHero, richText('i')]} home />)
    expect(types(container)).toEqual(['hero', 'richText'])
  })

  it('should put only the first Rich text block on the introduction band', () => {
    const { container } = render(
      <BlockRenderer blocks={[homeHero, richText('1'), richText('2')]} home />,
    )
    const bands = [...container.querySelectorAll('section')].filter((s) =>
      s.className.includes('bg-surface-50'),
    )
    expect(bands).toHaveLength(1)
  })

  it('should draw no introduction band when the Rich text is empty (S02 AC03)', () => {
    const empty = { id: 'e', blockType: 'richText' as const, content: text('') }
    const { container } = render(<BlockRenderer blocks={[homeHero, empty]} home />)
    expect(types(container)).toEqual(['hero'])
  })

  it('should show the hero without an image using the full width', () => {
    const { container } = render(
      <BlockRenderer blocks={[{ ...homeHero, image: media(null) }]} home />,
    )
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('section > div')?.className).not.toContain('grid-cols-2')
  })
})
