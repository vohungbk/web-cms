import { cache } from 'react'
import { getPayload } from 'payload'

import { PROJECTS_PER_PAGE, type ProjectFilter } from '@/lib/projects-page'
import { usableMedia } from '@/lib/usable-media'
import type { Media } from '@/payload-types'
import config from '@/payload.config'

const PUBLISHED = { _status: { equals: 'published' } } as const

// Featured first, then newest first (PRT-F03 Q2). The title and the id keep the order the same
// between two reads.
const PUBLIC_ORDER = ['-featured', '-publishedAt', 'title', 'id']

// Local API calls skip access rules, so the published filter is what keeps drafts private.
const CARD_FIELDS = {
  title: true,
  slug: true,
  summary: true,
  coverImage: true,
  technologies: true,
  featured: true,
  publishedAt: true,
} as const

// A deleted or incomplete file counts as no cover image (PRT-F03-S06). Omit keeps the other
// fields of the project and replaces the cover with a file that can be shown, or null.
const withCover = <T extends { coverImage?: number | Media | null }>(
  project: T,
): Omit<T, 'coverImage'> & { coverImage: Media | null } => ({
  ...project,
  coverImage: usableMedia(project.coverImage),
})

const filterWhere = ({ category, technology }: ProjectFilter) => ({
  ...PUBLISHED,
  ...(category ? { 'categories.slug': { equals: category } } : {}),
  ...(technology ? { 'technologies.name': { equals: technology } } : {}),
})

// One page of the list and how many pages the filter fills (PRT-F03-S01, S02, S05).
export async function findProjectsPage(page: number, filter: ProjectFilter = {}) {
  const payload = await getPayload({ config })
  const { docs, totalPages } = await payload.find({
    collection: 'projects',
    draft: false,
    // depth 1 loads the file of the cover image.
    depth: 1,
    sort: PUBLIC_ORDER,
    limit: PROJECTS_PER_PAGE,
    page,
    select: CARD_FIELDS,
    where: filterWhere(filter),
  })
  return { projects: docs.map(withCover), totalPages }
}

/** Categories and technologies used by published projects, for the filter (PRT-F03-S02). */
export async function findProjectFilters() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    draft: false,
    depth: 1,
    pagination: false,
    select: { categories: true, technologies: true },
    where: PUBLISHED,
  })
  const categories = new Map<string, string>()
  const technologies = new Set<string>()
  for (const project of docs) {
    for (const category of project.categories ?? []) {
      if (typeof category === 'object') categories.set(category.slug, category.name)
    }
    for (const { name } of project.technologies ?? []) technologies.add(name)
  }
  return {
    categories: [...categories].map(([slug, name]) => ({ slug, name })),
    technologies: [...technologies].sort((a, b) => a.localeCompare(b)),
  }
}

/** Featured projects for the Home page, in the same order (PRT-F03-S04). */
export async function findFeaturedProjects(limit = 6) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    draft: false,
    depth: 1,
    sort: PUBLIC_ORDER,
    limit,
    pagination: false,
    select: CARD_FIELDS,
    where: { ...PUBLISHED, featured: { equals: true } },
  })
  return docs.map(withCover)
}

/** The address and the last change of every published project, for the sitemap. */
export async function findProjectUrls() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    draft: false,
    depth: 0,
    pagination: false,
    select: { slug: true, updatedAt: true },
    where: PUBLISHED,
  })
  return docs
}

// One published project by its slug (PRT-F04-S07). Cached per request, because the page and its
// metadata read the same project. A draft, an unpublished or an unknown project is not found.
export const findPublishedProject = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'projects',
    draft: false,
    // depth 1 loads the files of the cover image and the gallery.
    depth: 1,
    limit: 1,
    where: { ...PUBLISHED, slug: { equals: slug } },
  })
  const project = docs[0]
  if (!project) return undefined
  return {
    ...withCover(project),
    gallery: (project.gallery ?? []).flatMap(({ id, image }) => {
      const file = usableMedia(image)
      return file ? [{ id, image: file }] : []
    }),
  }
})
