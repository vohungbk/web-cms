import { notFound } from 'next/navigation'

import type { SectionKey } from '@/lib/sections'
import { getSiteSettings } from '@/lib/site-settings'

// A page of a section that is switched off is not found, even by its direct address
// (PRT-F06-S04-AC05).
export async function requireSection(section: SectionKey) {
  const { sections } = await getSiteSettings()
  // A site with no section information keeps every section on.
  if (sections?.[section] === false) notFound()
}
