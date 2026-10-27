import { notFound } from 'next/navigation'

import { findPublishedPage } from '@/lib/published-pages'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-page.ts).
export const revalidate = 60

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
