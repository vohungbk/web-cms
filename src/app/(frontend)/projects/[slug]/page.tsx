import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PageLoading } from '@/components/PageLoading'
import { ProjectDetail } from '@/components/ProjectDetail'
import { SiteContactCta } from '@/components/SiteContactCta'
import { getEnv } from '@/lib/env'
import { findPublishedProject } from '@/lib/published-projects'
import { requireSection } from '@/lib/require-section'
import { buildMetadata, projectSeo } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const project = await findPublishedProject(slug)
  return project ? buildMetadata(projectSeo(project, getEnv().SERVER_URL)) : {}
}

// Project page (PRT-F04). The address is /projects/{slug}. A draft, an unpublished project, an
// unknown address or a section that is switched off is a 404. The check runs before the
// placeholder, so the status is 404 and not 200 (see PageLoading).
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireSection('projects')
  const { slug } = await params
  const project = await findPublishedProject(slug)
  if (!project) notFound()

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <ProjectDetail project={project} />
      </Suspense>
      <SiteContactCta />
    </main>
  )
}
