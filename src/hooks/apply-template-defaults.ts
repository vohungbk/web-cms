import type { GlobalBeforeChangeHook } from 'payload'

import {
  DEFAULT_SITE_TEMPLATE,
  resolveSections,
  SECTION_KEYS,
  TEMPLATE_DEFAULTS,
  type SiteTemplate,
} from '@/lib/sections'

// PRT-F06: choosing another site template resets the section toggles to the defaults of that
// template. When the administrator also changes a toggle in the same save, their choice stays.
export const applyTemplateDefaults: GlobalBeforeChangeHook = ({ data, originalDoc }) => {
  const template = data.siteTemplate as SiteTemplate | undefined
  const before = originalDoc?.siteTemplate ?? DEFAULT_SITE_TEMPLATE
  if (!template || template === before) return data

  const saved = resolveSections(before, originalDoc?.sections)
  const toggled = SECTION_KEYS.some((key) => {
    const value = data.sections?.[key]
    return value !== undefined && value !== saved[key]
  })
  if (toggled) return data

  return { ...data, sections: { ...TEMPLATE_DEFAULTS[template] } }
}
