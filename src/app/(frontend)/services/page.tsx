import { Suspense } from 'react'

import { BlockRenderer } from '@/components/BlockRenderer'
import { PageLoading } from '@/components/PageLoading'
import { ServicesCatalogue } from '@/components/ServicesCatalogue'
import { findPublishedPage } from '@/lib/published-pages'
import { SERVICES_PAGE_SLUG } from '@/lib/services-page'

// Safety net. Publishing the page and changing a service also refresh it at once
// (src/hooks/revalidate-page.ts, src/hooks/revalidate-services.ts).
export const revalidate = 60

// The services come from the Services collection, so the page answers without a CMS page too. The
// CMS page with the slug services adds the introduction, the extra text and the call to action
// (PUB-F03 R3, R4). Only its published copy is read.
export default async function ServicesPage() {
  const page = await findPublishedPage(SERVICES_PAGE_SLUG)

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <BlockRenderer
          blocks={page?.layout}
          pageSlug={SERVICES_PAGE_SLUG}
          services={{ title: page?.title ?? 'Services', catalogue: <ServicesCatalogue /> }}
        />
      </Suspense>
    </main>
  )
}
