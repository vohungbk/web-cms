import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { BlockRenderer } from '@/components/BlockRenderer'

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
const media = (url: string | null = '/media/a.png') =>
  ({ id: 1, alt: 'A cat', url, width: 100, height: 80, updatedAt: '', createdAt: '' }) as never

const types = (container: HTMLElement) =>
  [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

describe('block renderer (CMS-F03-S03-AC03)', () => {
  it('should render the blocks in the stored order', () => {
    const { container } = render(
      <BlockRenderer blocks={[{ id: '1', blockType: 'cta' }, hero('2'), richText('3')]} />,
    )
    expect(types(container)).toEqual(['cta', 'hero', 'richText'])
  })

  it('should skip a block of a removed type and keep the rest (CMS-F03-S11-AC02)', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          hero('1'),
          { id: '2', blockType: 'gallery' } as never,
          { id: '3', blockType: 'cta' },
        ]}
      />,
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

describe('rich text block (CMS-F03-S04-AC02)', () => {
  it('should show the formatted text', () => {
    const { container } = render(<BlockRenderer blocks={[richText('1')]} />)
    expect(container.querySelector('p')?.textContent).toBe('Body')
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
