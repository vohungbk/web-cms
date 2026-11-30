import type { SectionKey, Sections } from '@/lib/sections'

export type MenuItem = { label: string; href: string; button?: boolean }

// Items of the Figma Site header. It moves to the CMS when a navigation feature exists.
export const MENU_ITEMS: MenuItem[] = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact', button: true },
]

// Items that belong to a section leave the menu when that section is off (PRT-F06-S04-AC02).
const SECTION_OF_ITEM: Partial<Record<string, SectionKey>> = {
  '/services': 'services',
  '/blog': 'blog',
}

// Projects has no place in the default menu, which is the business site. It joins the menu, before
// Contact, when its section is on (PRT-F06, PRT-F03).
const PROJECTS_ITEM: MenuItem = { label: 'Projects', href: '/projects' }
// Profile follows Home when its section is on (PRT-F01-S04).
const PROFILE_ITEM: MenuItem = { label: 'Profile', href: '/profile' }

export const menuItemsFor = (sections: Sections): MenuItem[] => {
  const items = MENU_ITEMS.filter(({ href }) => {
    const section = SECTION_OF_ITEM[href]
    return !section || sections[section]
  })
  const base = sections.profile ? [...items.slice(0, 1), PROFILE_ITEM, ...items.slice(1)] : items
  if (!sections.projects) return base
  const contact = base.findIndex(({ href }) => href === '/contact')
  return contact === -1
    ? [...base, PROJECTS_ITEM]
    : [...base.slice(0, contact), PROJECTS_ITEM, ...base.slice(contact)]
}
