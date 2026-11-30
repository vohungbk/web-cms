// Sections of the site that an administrator can switch on or off (PRT-F06). This file has no
// imports, so Site Settings, hooks and the public pages can share it without a cycle.
export const SECTION_KEYS = ['services', 'projects', 'testimonials', 'blog'] as const
export type SectionKey = (typeof SECTION_KEYS)[number]
export type Sections = Record<SectionKey, boolean>

export const SECTION_LABELS: Record<SectionKey, string> = {
  services: 'Services',
  projects: 'Projects',
  testimonials: 'Testimonials',
  blog: 'Blog',
}

export const SITE_TEMPLATES = [
  { label: 'Business', value: 'business' },
  { label: 'Portfolio', value: 'portfolio' },
] as const
export type SiteTemplate = (typeof SITE_TEMPLATES)[number]['value']

// PRT-F06 Q2: what each site type starts with.
export const TEMPLATE_DEFAULTS: Record<SiteTemplate, Sections> = {
  business: { services: true, projects: false, testimonials: true, blog: true },
  portfolio: { services: false, projects: true, testimonials: true, blog: true },
}

export const DEFAULT_SITE_TEMPLATE: SiteTemplate = 'business'

type Stored = Partial<Record<SectionKey, boolean | null>> | null | undefined

/**
 * The sections that are on. A value that was never saved follows the template defaults, so a
 * site with no saved settings still works (PRT-F06-S02-AC03).
 */
export function resolveSections(template: string | null | undefined, stored?: Stored): Sections {
  const defaults =
    template === 'portfolio'
      ? TEMPLATE_DEFAULTS.portfolio
      : TEMPLATE_DEFAULTS[DEFAULT_SITE_TEMPLATE]
  return Object.fromEntries(
    SECTION_KEYS.map((key) => [key, stored?.[key] ?? defaults[key]]),
  ) as Sections
}
