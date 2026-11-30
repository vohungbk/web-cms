import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageIntro } from '@/components/AboutSections'
import { BlogPagination } from '@/components/BlogPagination'
import { BAND_INNER, CARD_LIST } from '@/components/HomeSections'
import { SiteContactCta } from '@/components/SiteContactCta'
import {
  ProjectCard,
  ProjectFilterBar,
  ProjectsEmpty,
  ProjectsNoMatch,
} from '@/components/ProjectCards'
import { parseBlogPage } from '@/lib/blog-page'
import { findProjectFilters, findProjectsPage } from '@/lib/published-projects'
import { parseFilterValue, projectsHref } from '@/lib/projects-page'
import { requireSection } from '@/lib/require-section'
import { buildMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Projects' })
}

// Project list (PRT-F03): published projects as cards, featured first and then newest first, 9 per
// page, with a filter by category or technology. Reading the query makes the page dynamic, so a
// published or unpublished project shows on the next request. A page that does not exist is a 404.
export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[]
    category?: string | string[]
    technology?: string | string[]
  }>
}) {
  // The query is read first: it makes the page dynamic, so a build-time "not found" is never kept.
  const query = await searchParams
  await requireSection('projects')
  const page = parseBlogPage(query.page)
  if (page === null) notFound()
  const filter = {
    category: parseFilterValue(query.category),
    technology: parseFilterValue(query.technology),
  }

  const [{ projects, totalPages }, filters] = await Promise.all([
    findProjectsPage(page, filter),
    findProjectFilters(),
  ])
  if (page > Math.max(totalPages, 1)) notFound()
  const filtered = Boolean(filter.category || filter.technology)

  return (
    <main>
      <PageIntro heading="Projects" bottom="pb-12 tablet:pb-16 desktop:pb-14" />
      <section className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20">
        <div className={`${BAND_INNER} flex flex-col gap-8 desktop:gap-12`}>
          <ProjectFilterBar {...filters} filter={filter} />
          {projects.length === 0 ? (
            filtered ? (
              <ProjectsNoMatch />
            ) : (
              <ProjectsEmpty />
            )
          ) : (
            <>
              <ul className={`${CARD_LIST} desktop:gap-y-8`}>
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} underHeading={false} />
                ))}
              </ul>
              <BlogPagination
                page={page}
                totalPages={totalPages}
                hrefFor={(number) => projectsHref(number, filter)}
              />
            </>
          )}
        </div>
      </section>
      <SiteContactCta />
    </main>
  )
}
