// The Home page is a normal CMS page with this slug (PUB-F01 Q1). It is served at "/", never at
// "/home". This file has no imports, so hooks and the Payload config can use it without a cycle.
export const HOME_SLUG = 'home'

// Public path of a page. Home lives at the site root.
export const publicPath = (slug: string) => (slug === HOME_SLUG ? '/' : `/${slug}`)
