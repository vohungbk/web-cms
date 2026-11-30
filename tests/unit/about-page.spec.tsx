import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPage } = vi.hoisted(() => ({ findPublishedPage: vi.fn() }))

// The page lookup reads the database. Its query is covered by the end-to-end specs.
// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/seo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/seo')>()),
  buildMetadata: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import PublicPage from '@/app/(frontend)/[slug]/page'
import { BlockRenderer } from '@/components/BlockRenderer'
import { PageLoading } from '@/components/PageLoading'
import { ABOUT_SLUG } from '@/lib/about'

const rich = (value: string) => ({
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

const media = (alt: string) =>
  ({
    id: 1,
    alt,
    url: '/media/a.png',
    width: 100,
    height: 80,
    updatedAt: '',
    createdAt: '',
  }) as never

const hero = { id: 'h', blockType: 'hero' as const, heading: 'Our shared ambition' }
const mission = { id: 'm', blockType: 'richText' as const, content: rich('Our mission text') }
const iwt = (id: string, heading: string, image: unknown = media(`${heading} photo`)) => ({
  id,
  blockType: 'imageWithText' as const,
  image: image as never,
  heading,
  text: `${heading} text`,
  imagePosition: 'left' as const,
})

const renderAbout = (layout: unknown[]) =>
  render(<BlockRenderer blocks={layout as never} about={{ title: 'About' }} />)

beforeEach(() => findPublishedPage.mockReset())

describe('About story and mission (PUB-F02-S01-AC01, AC02, AC04)', () => {
  it('should show the story and the mission from the CMS blocks', () => {
    renderAbout([hero, iwt('s', 'Our story'), mission])

    expect(screen.getByRole('heading', { level: 2, name: 'Our story' })).toBeTruthy()
    expect(screen.getByText('Our story text')).toBeTruthy()
    expect(screen.getByText('Our mission text')).toBeTruthy()
  })

  it('should make the Hero heading the only h1', () => {
    renderAbout([hero, iwt('s', 'Our story')])

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Our shared ambition' })).toBeTruthy()
  })

  it('should use the page title as the h1 when the page has no Hero', () => {
    renderAbout([iwt('s', 'Our story')])

    expect(screen.getByRole('heading', { level: 1, name: 'About' })).toBeTruthy()
  })

  it('should show the alt text and keep the text when the image is broken (AC03)', () => {
    renderAbout([hero, iwt('s', 'Our story')])

    expect(screen.getByRole('img', { name: 'Our story photo' })).toBeTruthy()
    expect(screen.getByText('Our story text')).toBeTruthy()
  })

  it('should keep the text when the image was deleted', () => {
    const { container } = renderAbout([hero, iwt('s', 'Our story', null)])

    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('Our story text')).toBeTruthy()
  })
})

describe('About team or profile (PUB-F02-S02)', () => {
  it('should show the Image with text blocks after the story as team cards (AC01, AC03)', () => {
    const { container } = renderAbout([
      hero,
      iwt('s', 'Our story'),
      iwt('a', 'Alex Morgan'),
      iwt('b', 'Jamie Patel'),
    ])

    expect(container.querySelectorAll('[data-testid="about-team-item"]')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'Jamie Patel' })).toBeTruthy()
  })

  it('should hide the section when there is no team content (AC02)', () => {
    const { container } = renderAbout([hero, iwt('s', 'Our story'), mission])

    expect(container.querySelector('section[data-block-type="team"]')).toBeNull()
    expect(screen.getByText('Our mission text')).toBeTruthy()
  })

  it('should build the section from content blocks only (AC04)', () => {
    const { container } = renderAbout([
      hero,
      iwt('s', 'Our story'),
      iwt('a', 'Alex Morgan'),
      mission,
    ])

    const types = [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

    expect(types).toEqual(['hero', 'imageWithText', 'team', 'richText'])
  })
})

describe('About page route (PUB-F02-S04)', () => {
  it('should read the published page with the slug about and open it (AC03)', async () => {
    findPublishedPage.mockResolvedValue({ title: 'About', layout: [hero] })

    render(await PublicPage({ params: Promise.resolve({ slug: ABOUT_SLUG }) }))

    expect(findPublishedPage).toHaveBeenCalledWith('about')
    expect(screen.getByRole('heading', { level: 1, name: 'Our shared ambition' })).toBeTruthy()
  })

  it('should show not found when About is unpublished or missing (AC01, AC04)', async () => {
    findPublishedPage.mockResolvedValue(undefined)

    await expect(PublicPage({ params: Promise.resolve({ slug: ABOUT_SLUG }) })).rejects.toThrow(
      'NEXT_NOT_FOUND',
    )
  })

  it('should show the loading placeholder while the blocks load', async () => {
    findPublishedPage.mockResolvedValue({ title: 'About', layout: [] })

    const main = (await PublicPage({ params: Promise.resolve({ slug: ABOUT_SLUG }) })) as {
      props: { children: { props: { fallback: { type: unknown } } } }
    }

    expect(main.props.children.props.fallback.type).toBe(PageLoading)
  })
})
