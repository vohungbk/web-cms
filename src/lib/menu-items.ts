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

export const menuItemsFor = (sections: Sections): MenuItem[] => {
  const items = MENU_ITEMS.filter(({ href }) => {
    const section = SECTION_OF_ITEM[href]
    return !section || sections[section]
  })
  if (!sections.projects) return items
  const contact = items.findIndex(({ href }) => href === '/contact')
  return contact === -1
    ? [...items, PROJECTS_ITEM]
    : [...items.slice(0, contact), PROJECTS_ITEM, ...items.slice(contact)]
}
