# Rendering and client code

How each public route is rendered, how it is refreshed, and which code the browser gets. Source:
the `revalidate` exports and the hooks in `src/hooks/`. Update this file when a route changes
(PUB-F12-S06-AC05).

## Rendering per route

| Route              | Strategy                                                          | Refreshed when                                      |
| ------------------ | ----------------------------------------------------------------- | --------------------------------------------------- |
| `/`                | Cached page, `revalidate = 60`                                    | The Home page or Site Settings change, or 60 s pass |
| `/[slug]` (pages)  | Generated on the first visit, then cached, `revalidate = 60`      | The page is published, changed or deleted, or 60 s  |
| `/services`        | Cached page, `revalidate = 60`                                    | A service or the Services page changes, or 60 s     |
| `/services/[slug]` | Generated on the first visit, then cached, `revalidate = 60`      | Any service changes, or 60 s                        |
| `/blog/[slug]`     | Generated on the first visit, then cached, `revalidate = 60`      | The post is published, changed or deleted, or 60 s  |
| `/blog`            | Rendered on every request                                         | Always current                                      |
| `/contact`         | Cached page, `revalidate = 60`, the form posts to a server action | Site Settings change, or 60 s                       |
| `/sitemap.xml`     | Cached, `revalidate = 60`                                         | A page, post or service changes, or 60 s            |
| `/robots.txt`      | Built from `APP_ENV` and `SERVER_URL`                             | A new deployment                                    |

- The Blog list reads `?page=`, which makes it dynamic on purpose, so a post that is published or
  unpublished shows on the next request (PUB-F04-S06). It is the one route that does not follow
  "static and refreshed on demand".
- Routes with a `[slug]` are not built ahead of time. Next.js generates a page on the first visit
  and serves it from the cache after that.
- Publishing, editing, unpublishing and deleting call `revalidatePath` in the collection hooks, so
  a change shows at once. The 60 second `revalidate` is the fallback.
- A draft preview never uses the cache (CMS-F10).

## Client code

The browser gets JavaScript only from components marked `'use client'`. The public site has
four: the menu, the contact form and the two error pages. `tests/unit/client-components.spec.ts`
lists every client component, so adding one fails that spec until the list is changed on purpose.

Before a release (PUB-F12-S05-AC03): run `pnpm build` and compare the size of
`.next/static/chunks` with the last release. Look for the cause of a jump before shipping.

## Images

All public images go through `MediaImage` and `next/image` (see `next.config.ts`).
