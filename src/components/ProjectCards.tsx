import Link from 'next/link'

import {
  BAND_INNER,
  CARD_IMAGE,
  CARD_LINK,
  CARD_LIST,
  ItemTitle,
  SECTION_BAND,
  SectionHeader,
} from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { TOUCH_TARGET } from '@/lib/link-styles'
import { findFeaturedProjects, type findProjectsPage } from '@/lib/published-projects'
import { projectsHref, type ProjectFilter } from '@/lib/projects-page'

type ProjectCardData = Awaited<ReturnType<typeof findProjectsPage>>['projects'][number]

// Technology tags of a project (PRT-F04-S04). Nothing is drawn when there are none.
export function ProjectTags({ technologies }: { technologies?: ProjectCardData['technologies'] }) {
  const names = (technologies ?? []).map(({ name }) => name)
  if (names.length === 0) return null
  return (
    <ul aria-label="Technologies" className="flex flex-wrap gap-2">
      {names.map((name) => (
        <li
          key={name}
          className="rounded-control bg-primary-50 px-2 py-1 text-sm leading-[1.3125rem] font-medium text-primary-700"
        >
          {name}
        </li>
      ))}
    </ul>
  )
}

// Card of a project (PRT-F03-S01): cover image, title, summary and technology tags, built like
// the article card of the Blog. The whole card opens the project. A project without a usable
// cover image shows without the image area, so the card keeps its layout (PRT-F03-S06).
export function ProjectCard({
  project,
  underHeading,
  imageClassName = 'aspect-video desktop:aspect-auto desktop:h-[202.5px]',
}: {
  project: ProjectCardData
  underHeading: boolean
  imageClassName?: string
}) {
  const image = project.coverImage
  return (
    <li
      data-testid="project-item"
      className={`${CARD_LINK} relative flex flex-col overflow-hidden`}
    >
      {image && (
        <div className={`${imageClassName} ${CARD_IMAGE}`}>
          <MediaImage media={image} sizes="(min-width: 1024px) 384px, 100vw" decorative />
        </div>
      )}
      <div className="flex flex-col gap-3 p-6">
        <ItemTitle underHeading={underHeading}>
          <Link
            href={`/projects/${project.slug}`}
            className="after:absolute after:inset-0 hover:text-primary-700"
          >
            {project.title}
          </Link>
        </ItemTitle>
        <p className="text-base leading-[1.625rem] text-text-600">{project.summary}</p>
        <ProjectTags technologies={project.technologies} />
      </div>
    </li>
  )
}

const CHIP = `${TOUCH_TARGET} rounded-control border px-4 text-sm leading-5 font-medium`

function Chip({ href, current, children }: { href: string; current: boolean; children: string }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'true' : undefined}
      className={`${CHIP} ${
        current
          ? 'border-primary-600 bg-primary-600 text-white'
          : 'border-border-200 text-text-600 transition-colors hover:border-primary-600 hover:text-primary-700'
      }`}
    >
      {children}
    </Link>
  )
}

// Filter of the project list (PRT-F03-S02): categories and technologies that published projects
// use, and "All" to clear the filter. Nothing is drawn when no project has either.
export function ProjectFilterBar({
  categories,
  technologies,
  filter,
}: {
  categories: Array<{ slug: string; name: string }>
  technologies: string[]
  filter: ProjectFilter
}) {
  if (categories.length === 0 && technologies.length === 0) return null
  const none = !filter.category && !filter.technology
  return (
    <nav aria-label="Filter projects" className="flex flex-wrap gap-2">
      <Chip href="/projects" current={none}>
        All
      </Chip>
      {categories.map(({ slug, name }) => (
        <Chip
          key={`c-${slug}`}
          href={projectsHref(1, { category: slug })}
          current={filter.category === slug}
        >
          {name}
        </Chip>
      ))}
      {technologies.map((name) => (
        <Chip
          key={`t-${name}`}
          href={projectsHref(1, { technology: name })}
          current={filter.technology === name}
        >
          {name}
        </Chip>
      ))}
    </nav>
  )
}

const PANEL =
  'flex min-h-80 flex-col items-center justify-center gap-4 rounded-card border border-border-200 bg-surface-50 p-6 text-center tablet:p-12'

// Empty state of the list (PRT-F03-S02-AC05): a friendly panel, no error.
export function ProjectsEmpty() {
  return (
    <div className={PANEL}>
      <h2 className="text-2xl leading-[1.9375rem] font-semibold">No projects yet</h2>
      <p className="max-w-[32.5rem] text-base leading-[1.625rem] text-text-600">
        New work is on its way. Check back soon.
      </p>
    </div>
  )
}

// A filter that matches nothing keeps the same panel size, so the layout stays intact
// (PRT-F03-S02-AC02, AC04).
export function ProjectsNoMatch() {
  return (
    <div className={PANEL}>
      <h2 className="text-2xl leading-[1.9375rem] font-semibold">No projects match this filter</h2>
      <Link
        href="/projects"
        className={`${TOUCH_TARGET} font-semibold text-primary-600 hover:underline`}
      >
        Show all projects
      </Link>
    </div>
  )
}

// Featured projects on the Home page (PRT-F03-S04): the section is left out when no project is
// featured, and the "view all" link opens the project list.
export async function HomeFeaturedProjects() {
  const projects = await findFeaturedProjects()
  if (projects.length === 0) return null
  return (
    <section data-block-type="featuredProjects" className={`reveal ${SECTION_BAND}`}>
      <div className={`${BAND_INNER} flex flex-col gap-8`}>
        <SectionHeader heading="Featured projects" linkLabel="View all projects" href="/projects" />
        <ul className={CARD_LIST}>
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              underHeading
              imageClassName="h-[202.5px]"
            />
          ))}
        </ul>
      </div>
    </section>
  )
}
