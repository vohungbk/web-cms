import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { findPublishedPage } from '@/lib/published-pages'
import { buildMetadata } from '@/lib/seo'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-page.ts).
export const revalidate = 60

// Pages have no SEO values yet, so the Site Settings defaults apply (CMS-F07-S08-AC04).
export const generateMetadata = (): Promise<Metadata> => buildMetadata()

export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await findPublishedPage(slug)
  if (!page) notFound()

  return (
    <main className="mx-auto max-w-site px-4 py-12 tablet:px-6 desktop:px-8">
      <h1 className="text-[32px] leading-tight font-bold tablet:text-[44px]">{page.title}</h1>
    </main>
  )
}
