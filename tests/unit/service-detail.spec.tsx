import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findService } = vi.hoisted(() => ({ findService: vi.fn() }))

// The lookup reads the database. Its query is covered by the end-to-end specs.
vi.mock('@/lib/services', () => ({ findService }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import ServicePage, { generateMetadata } from '@/app/(frontend)/services/[slug]/page'
import { PageLoading } from '@/components/PageLoading'

const text = (value: string) => ({
  type: 'paragraph',
  version: 1,
  children: [{ type: 'text', version: 1, text: value, format: 0, mode: 'normal', style: '' }],
})
const heading = (value: string) => ({
  type: 'heading',
  tag: 'h2',
  version: 1,
  children: [{ type: 'text', version: 1, text: value, format: 0, mode: 'normal', style: '' }],
})
const rich = (...children: unknown[]) => ({
  root: {
    type: 'root',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: 'ltr' as const,
    children,
  },
})
const photo = { id: 1, alt: 'Team at a table', url: '/media/a.png', width: 100, height: 80 }

const service = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  title: 'Business strategy',
  summary: 'A clear direction for your business.',
  description: rich(heading('Step back'), text('We look at the bigger picture.')),
  image: null,
  ...extra,
})

const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

beforeEach(() => findService.mockReset())

describe('service detail page (PUB-F03-S04)', () => {
  it('should show the service title as the only h1 (AC01)', async () => {
    findService.mockResolvedValue(service())

    render(await ServicePage(params('business-strategy')))

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Business strategy' })).toBeTruthy()
    expect(screen.getByText('A clear direction for your business.')).toBeTruthy()
  })

  it('should show the full description (AC02)', async () => {
    findService.mockResolvedValue(service())

    render(await ServicePage(params('business-strategy')))

    expect(screen.getByRole('heading', { level: 2, name: 'Step back' })).toBeTruthy()
    expect(screen.getByText('We look at the bigger picture.')).toBeTruthy()
  })

  it('should show the image with its alt text when the service has one (AC03)', async () => {
    findService.mockResolvedValue(service({ image: photo }))

    render(await ServicePage(params('business-strategy')))

    expect(screen.getByRole('img', { name: 'Team at a table' })).toBeTruthy()
  })

  it('should show no image area when the service has no image (AC03)', async () => {
    findService.mockResolvedValue(service())

    const { container } = render(await ServicePage(params('business-strategy')))

    expect(container.querySelector('img')).toBeNull()
  })

  it('should leave the description out when it is empty', async () => {
    findService.mockResolvedValue(service({ description: rich(text('')) }))

    const { container } = render(await ServicePage(params('business-strategy')))

    expect(container.querySelectorAll('section')).toHaveLength(1)
  })

  it('should not show a second h1 when the description holds an h1', async () => {
    const h1 = { ...heading('Inside'), tag: 'h1' }
    findService.mockResolvedValue(service({ description: rich(h1) }))

    render(await ServicePage(params('business-strategy')))

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })
})

describe('service address (PUB-F03-S05)', () => {
  it('should look the service up by the slug of the address (AC01, AC05)', async () => {
    findService.mockResolvedValue(service())

    await ServicePage(params('business-strategy'))

    expect(findService).toHaveBeenCalledWith('business-strategy')
  })

  it('should show not found for an unknown, deleted or removed slug (AC02, AC03, AC04)', async () => {
    findService.mockResolvedValue(undefined)

    await expect(ServicePage(params('no-such-service'))).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('should use the title and the summary as the page metadata', async () => {
    findService.mockResolvedValue(service())

    expect(await generateMetadata(params('business-strategy'))).toEqual({
      title: 'Business strategy',
      description: 'A clear direction for your business.',
    })
  })

  it('should return no metadata for an unknown slug', async () => {
    findService.mockResolvedValue(undefined)

    expect(await generateMetadata(params('nope'))).toEqual({})
  })
})

describe('return to services (PUB-F03-S06-AC01)', () => {
  it('should link back to the Services list', async () => {
    findService.mockResolvedValue(service())

    render(await ServicePage(params('business-strategy')))

    expect(screen.getByRole('link', { name: /Back to services/ }).getAttribute('href')).toBe(
      '/services',
    )
  })
})

describe('service detail loading state (PUB-F03-S08-AC03)', () => {
  it('should show the loading placeholder while the content loads', async () => {
    findService.mockResolvedValue(service())

    const main = (await ServicePage(params('business-strategy'))) as {
      props: { children: { props: { fallback: { type: unknown } } } }
    }

    expect(main.props.children.props.fallback.type).toBe(PageLoading)
  })
})
