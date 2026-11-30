import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PageLoading } from '@/components/PageLoading'
import { ServiceDetail } from '@/components/ServiceDetail'
import { SiteContactCta } from '@/components/SiteContactCta'
import { getEnv } from '@/lib/env'
import { requireSection } from '@/lib/require-section'
import { buildMetadata, serviceSeo } from '@/lib/seo'
import { findService } from '@/lib/services'

// Safety net. Changing or deleting a service also refreshes the public pages at once
// (src/hooks/revalidate-services.ts), so a removed service is not found on the next visit (E3).
export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const service = await findService(slug)
  return service ? buildMetadata(serviceSeo(service, getEnv().SERVER_URL)) : {}
}

// The detail address is /services/{slug} (PUB-F03 Q3). An unknown or deleted slug is not found (E2).
export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  await requireSection('services')
  const { slug } = await params
  const service = await findService(slug)
  if (!service) notFound()

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <ServiceDetail service={service} />
      </Suspense>
      <SiteContactCta />
    </main>
  )
}
