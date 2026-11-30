import Link from 'next/link'

import { PAGE_H1, PAGE_LEAD } from '@/components/AboutSections'
import { BAND_INNER } from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { PostContent } from '@/components/PostContent'
import { ProjectGallery } from '@/components/ProjectGallery'
import { ProjectTags } from '@/components/ProjectCards'
import { isEmptyRichText } from '@/lib/blocks'
import { TEXT_LINK } from '@/lib/link-styles'
import type { findPublishedProject } from '@/lib/published-projects'
import type { Project } from '@/payload-types'

type ProjectData = NonNullable<Awaited<ReturnType<typeof findPublishedProject>>>

const BUTTON =
  'inline-flex min-h-11 items-center rounded-control bg-primary-600 px-6 text-base leading-6 font-semibold text-white hover:bg-primary-700'
const SECONDARY =
  'inline-flex min-h-11 items-center rounded-control border border-border-200 px-6 text-base leading-6 font-semibold text-text-900 hover:text-primary-700'
const HEADING =
  'text-[1.625rem] leading-[1.9375rem] font-bold tablet:text-[2rem] tablet:leading-[2.375rem]'

// The text sections of a case study. A section with no text is left out (PRT-F04-S02-AC04).
function CaseStudySection({ heading, content }: { heading: string; content?: Project['outcome'] }) {
  if (!content || isEmptyRichText(content)) return null
  return (
    <section className="flex flex-col gap-4">
      <h2 className={HEADING}>{heading}</h2>
      <PostContent data={content} />
    </section>
  )
}

// External links open in a new tab and are used as they were typed (PRT-F04-S05, S06).
function ExternalLink({
  href,
  className,
  children,
}: {
  href: string
  className: string
  children: string
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

// Project page (PRT-F04), built like the Blog detail page: back link, the title as the h1, the
// summary, the technology tags and the links, the cover image, then the case study in a 680 px
// column from 1024 px. A section without data is left out and the layout stays the same.
export function ProjectDetail({ project }: { project: ProjectData }) {
  const { coverImage: image, liveUrl, repositoryUrl, gallery } = project
  return (
    <article>
      <header className="px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10 desktop:pt-12 desktop:pb-10">
        <div className={`${BAND_INNER} flex flex-col gap-8`}>
          <Link href="/projects" className={`${TEXT_LINK} self-start`}>
            <span aria-hidden="true">&larr;</span>
            Back to projects
          </Link>
          <div className="flex flex-col items-center gap-5 text-center">
            <h1 className={`${PAGE_H1} max-w-[62.25rem]`}>{project.title}</h1>
            <p className={`${PAGE_LEAD} max-w-[42.5rem]`}>{project.summary}</p>
            <div className="flex justify-center">
              <ProjectTags technologies={project.technologies} />
            </div>
            {(liveUrl || repositoryUrl) && (
              <div className="flex flex-wrap justify-center gap-3">
                {liveUrl && (
                  <ExternalLink href={liveUrl} className={BUTTON}>
                    Live demo
                  </ExternalLink>
                )}
                {repositoryUrl && (
                  <ExternalLink href={repositoryUrl} className={SECONDARY}>
                    Source code
                  </ExternalLink>
                )}
              </div>
            )}
          </div>
          {image && (
            <div className="aspect-video overflow-hidden rounded-card desktop:aspect-auto desktop:h-[28.5rem] [&_img]:size-full [&_img]:object-cover">
              <MediaImage
                media={{ ...image, caption: null }}
                sizes="(min-width: 1280px) 1200px, 100vw"
                priority
              />
            </div>
          )}
        </div>
      </header>
      <div className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pt-6 desktop:pb-20">
        <div className="mx-auto flex flex-col gap-10 desktop:max-w-[42.5rem]">
          <CaseStudySection heading="Challenge" content={project.challenge} />
          <CaseStudySection heading="Solution" content={project.solution} />
          <CaseStudySection heading="Outcome" content={project.outcome} />
        </div>
        {gallery.length > 0 && (
          <section className={`${BAND_INNER} mt-10 flex flex-col gap-6`}>
            <h2 className={HEADING}>Gallery</h2>
            <ProjectGallery
              images={gallery.map(({ id, image: file }) => ({
                id,
                url: file.url as string,
                alt: file.alt,
                width: file.width as number,
                height: file.height as number,
              }))}
            />
          </section>
        )}
        <div className="mx-auto mt-12 flex flex-col gap-6 desktop:max-w-[42.5rem]">
          <Link href="/contact" className={`${BUTTON} self-start`}>
            Contact me
          </Link>
          <Link href="/projects" className={`${TEXT_LINK} self-start`}>
            <span aria-hidden="true">&larr;</span>
            Back to projects
          </Link>
        </div>
      </div>
    </article>
  )
}
