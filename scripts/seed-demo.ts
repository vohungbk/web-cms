import 'dotenv/config'
import { getPayload, type CollectionSlug, type Payload } from 'payload'

import config from '@payload-config'

import { CATALOGUE, MEDIA_PREFIX, type ImageKey } from './demo/catalogue'
import { PROJECTS } from './demo/content-projects'
import { POSTS } from './demo/content-posts'
import { SERVICES } from './demo/content-services'
import { CATEGORIES, DEMO_SITE_NAME, PAGES, SETTINGS, type SeedBlock } from './demo/content-pages'
import { drawImage, drawLogo } from './demo/images'

// Seeds the demo website of Northstar Digital Studio (a fictional agency) through the Payload Local
// API. Usage: pnpm seed:demo [--reset] [--force] [--replace-site-settings]. Read docs/demo-seed.md.
//
// How demo records are told apart from your own:
// - Pages, posts, projects, services and categories are found by the fixed slugs in scripts/demo.
// - Media files all start with "northstar-". They have no caption, because the public pages print it.
// The seed only ever touches those, so other content stays as it is.
const args = new Set(process.argv.slice(2))
const RESET = args.has('--reset')
const FORCE = args.has('--force')
const REPLACE_SETTINGS = args.has('--replace-site-settings')

type Log = (message: string) => void
const log: Log = (message) => console.log(`[seed:demo] ${message}`)

const MANIFEST: Record<Exclude<CollectionSlug, 'media'> & string, string[]> = {
  pages: PAGES.map(({ slug }) => slug),
  posts: POSTS.map(({ slug }) => slug),
  projects: PROJECTS.map(({ slug }) => slug),
  services: SERVICES.map(({ slug }) => slug),
  categories: CATEGORIES.map(({ slug }) => slug),
} as never

const bySlug = (slug: string) => ({ slug: { equals: slug } })

async function countDemoMedia(payload: Payload) {
  const { totalDocs } = await payload.count({
    collection: 'media',
    where: { filename: { like: MEDIA_PREFIX } },
  })
  return totalDocs
}

// Stops before anything is written when a demo slug is already used by content that the seed did
// not create. A first run on an empty or a seeded site passes. --force accepts the overwrite.
async function checkConflicts(payload: Payload) {
  if (FORCE || (await countDemoMedia(payload)) > 0) return
  const conflicts: string[] = []
  for (const [collection, slugs] of Object.entries(MANIFEST)) {
    const { docs } = await payload.find({
      collection: collection as 'pages',
      where: { slug: { in: slugs } },
      limit: slugs.length,
      depth: 0,
      draft: true,
    })
    for (const doc of docs) conflicts.push(`${collection}/${doc.slug}`)
  }
  if (conflicts.length > 0) {
    throw new Error(
      `These records already exist and were not created by the demo seed: ${conflicts.join(', ')}. ` +
        'Nothing was changed. Use --force to overwrite them, or run against an empty database.',
    )
  }
}

async function resetDemoContent(payload: Payload) {
  for (const [collection, slugs] of Object.entries(MANIFEST)) {
    await payload.delete({
      collection: collection as 'pages',
      where: { slug: { in: slugs } },
      depth: 0,
    })
  }
  await payload.delete({
    collection: 'media',
    where: { filename: { like: MEDIA_PREFIX } },
    depth: 0,
  })
  log('Removed the demo records and demo media.')
}

const mediaIds = new Map<ImageKey, number>()

async function ensureMedia(payload: Payload, key: ImageKey) {
  const cached = mediaIds.get(key)
  if (cached) return cached

  const entry = CATALOGUE[key]
  const filename = `${MEDIA_PREFIX}${entry.file}`
  const found = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })
  const existing = found.docs[0]
  if (existing) {
    // Keep the alt text in step with the catalogue, without uploading the file again.
    if (existing.alt !== entry.alt || existing.caption) {
      await payload.update({
        collection: 'media',
        id: existing.id,
        data: { alt: entry.alt, caption: null },
      })
    }
    mediaIds.set(key, existing.id)
    return existing.id
  }

  const isPng = 'format' in entry && entry.format === 'png'
  const data = isPng ? await drawLogo() : await drawImage(filename, entry.spec)
  const created = await payload.create({
    collection: 'media',
    data: { alt: entry.alt },
    file: { data, name: filename, mimetype: isPng ? 'image/png' : 'image/jpeg', size: data.length },
  })
  mediaIds.set(key, created.id)
  return created.id
}

// Creates the record, or updates the one that already has this slug, so a second run adds nothing.
// `data` is checked by Payload against the collection fields when it is saved.
async function upsert(
  payload: Payload,
  collection: 'pages' | 'posts' | 'projects' | 'services' | 'categories',
  slug: string,
  data: Record<string, unknown>,
) {
  const found = await payload.find({
    collection,
    where: bySlug(slug),
    limit: 1,
    depth: 0,
    draft: true,
  })
  const existing = found.docs[0]
  if (existing) {
    const updated = await payload.update({ collection, id: existing.id, data: data as never })
    return updated.id as number
  }
  const created = await payload.create({ collection, data: data as never })
  return created.id as number
}

async function seedCategories(payload: Payload) {
  const ids = new Map<string, number>()
  for (const { slug, name } of CATEGORIES) {
    ids.set(name, await upsert(payload, 'categories', slug, { name, slug }))
  }
  return ids
}

async function seedServices(payload: Payload) {
  for (const service of SERVICES) {
    await upsert(payload, 'services', service.slug, {
      title: service.title,
      slug: service.slug,
      summary: service.summary,
      description: service.description,
      image: await ensureMedia(payload, service.image),
      sortOrder: service.sortOrder,
      isFeatured: true,
    })
  }
}

async function seedProjects(payload: Payload, categories: Map<string, number>) {
  for (const project of PROJECTS) {
    const category = categories.get(project.industry)
    if (!category) throw new Error(`Unknown category ${project.industry}`)
    const gallery = await Promise.all(
      project.gallery.map(async (key) => ({ image: await ensureMedia(payload, key) })),
    )
    await upsert(payload, 'projects', project.slug, {
      title: project.title,
      slug: project.slug,
      summary: project.summary,
      coverImage: await ensureMedia(payload, project.cover),
      featured: project.featured,
      categories: [category],
      technologies: project.technologies.map((name) => ({ name })),
      challenge: project.challenge,
      solution: project.solution,
      outcome: project.outcome,
      gallery,
      seo: { ...project.seo, image: await ensureMedia(payload, project.cover) },
      publishedAt: project.publishedAt,
      _status: 'published',
    })
  }
}

async function seedPosts(payload: Payload, categories: Map<string, number>) {
  for (const post of POSTS) {
    const cover = await ensureMedia(payload, post.cover)
    await upsert(payload, 'posts', post.slug, {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featuredImage: cover,
      author: post.author,
      categories: post.categories.map((name) => {
        const id = categories.get(name)
        if (!id) throw new Error(`Unknown category ${name}`)
        return id
      }),
      publishedAt: post.publishedAt,
      seo: { ...post.seo, image: cover },
      _status: 'published',
    })
  }
}

async function blockData(payload: Payload, slug: string, block: SeedBlock, index: number) {
  const id = `demo-${slug}-${index + 1}`
  switch (block.blockType) {
    case 'hero':
      return {
        ...block,
        id,
        image: block.image ? await ensureMedia(payload, block.image) : undefined,
      }
    case 'imageWithText':
      return { ...block, id, image: await ensureMedia(payload, block.image) }
    case 'testimonials':
      return { ...block, id }
    default:
      return { ...block, id }
  }
}

async function seedPages(payload: Payload) {
  for (const page of PAGES) {
    const layout = await Promise.all(
      page.layout.map((block, index) => blockData(payload, page.slug, block, index)),
    )
    await upsert(payload, 'pages', page.slug, {
      title: page.title,
      slug: page.slug,
      featuredImage: page.image ? await ensureMedia(payload, page.image) : undefined,
      layout,
      seo: {
        title: page.seo.title,
        description: page.seo.description,
        image: page.seo.image ? await ensureMedia(payload, page.seo.image) : undefined,
      },
      _status: 'published',
    })
  }
}

async function seedSiteSettings(payload: Payload) {
  const current = await payload.findGlobal({ slug: 'siteSettings', depth: 0 })
  const ownSettings = current.siteName && current.siteName !== DEMO_SITE_NAME
  if (ownSettings && !REPLACE_SETTINGS) {
    log(
      `Site Settings already hold "${current.siteName}". They were left as they are. ` +
        'Use --replace-site-settings to replace them with the demo settings.',
    )
    return
  }

  // Changing the template resets the section switches, so the template is saved first and the
  // sections in a second save. The Portfolio template draws the contact call to action under the
  // blocks of every page, after the featured projects of the Home page.
  await payload.updateGlobal({
    slug: 'siteSettings',
    // The site name is required, so an empty database needs it in this first save too.
    data: { siteTemplate: 'portfolio', siteName: SETTINGS.siteName },
    depth: 0,
  })
  await payload.updateGlobal({
    slug: 'siteSettings',
    depth: 0,
    data: {
      sections: { services: true, projects: true, testimonials: true, blog: true, profile: false },
      siteName: SETTINGS.siteName,
      tagline: SETTINGS.tagline,
      logo: await ensureMedia(payload, 'logo'),
      contactEmail: SETTINGS.contactEmail,
      contactCta: SETTINGS.contactCta,
      footerContent: SETTINGS.footer as never,
      defaultSocialImage: await ensureMedia(payload, 'social'),
      defaultSeoTitle: SETTINGS.defaultSeoTitle,
      defaultSeoDescription: SETTINGS.defaultSeoDescription,
    },
  })
}

// Reads everything back through the same queries as the public site and fails on a broken link.
async function verify(payload: Payload) {
  const counts = {
    pages: PAGES.length,
    posts: POSTS.length,
    projects: PROJECTS.length,
    services: SERVICES.length,
  }
  for (const collection of ['pages', 'posts', 'projects'] as const) {
    const { docs } = await payload.find({
      collection,
      where: {
        and: [{ slug: { in: MANIFEST[collection] } }, { _status: { equals: 'published' } }],
      },
      depth: 1,
      limit: 100,
      draft: false,
    })
    if (docs.length !== counts[collection]) {
      throw new Error(
        `Expected ${counts[collection]} published ${collection}, found ${docs.length}.`,
      )
    }
  }
  const { totalDocs: services } = await payload.count({
    collection: 'services',
    where: { slug: { in: MANIFEST.services } },
  })
  if (services !== counts.services) throw new Error(`Expected ${counts.services} services.`)
  const media = await countDemoMedia(payload)
  log(
    `Ready: ${PAGES.length} pages, ${SERVICES.length} services, ${PROJECTS.length} projects, ` +
      `${POSTS.length} posts, ${CATEGORIES.length} categories, ${media} media files.`,
  )
}

async function main() {
  // A production database holds real content, so the seed refuses to run there.
  if (process.env.APP_ENV === 'production') {
    throw new Error('The demo seed does not run when APP_ENV is production.')
  }
  const payload = await getPayload({ config })
  await checkConflicts(payload)
  if (RESET) await resetDemoContent(payload)
  const categories = await seedCategories(payload)
  await seedServices(payload)
  await seedProjects(payload, categories)
  await seedPosts(payload, categories)
  await seedPages(payload)
  await seedSiteSettings(payload)
  await verify(payload)
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
