# SEO defaults and fallbacks

A page uses its own SEO value when it has one. An empty value falls back to the Site Settings
default. If there is no default either, the fallback below applies (CMS-F08 R2).

| Value          | Page value        | Site Settings default   | Fallback when both are empty                           |
| -------------- | ----------------- | ----------------------- | ------------------------------------------------------ |
| Title          | SEO title         | Default SEO title       | Site name (`Web CMS` when the name is empty)           |
| Description    | SEO desc.         | Default SEO description | No description tag                                     |
| Social image   | SEO image         | Default social image    | No image tag                                           |
| Canonical      | Canonical         | none                    | Own public URL when `SERVER_URL` is set, else none     |
| Open Graph URL | same as Canonical | none                    | Same as the canonical: none when there is no canonical |

- A deleted SEO image clears itself on the page, so the default social image is used.
- Saving Site Settings refreshes every public page, so new defaults apply on the next render.
- Saving or publishing a page refreshes its public URL, so new values show on the next render.

## Home page

- Home is the CMS page with the slug `home`. It is served at `/`, never at `/home`.
- Its title, description and social image follow the same rules as every page: its own SEO value,
  then the Site Settings default, then the fallback in the table above.
- Its canonical address is the site root (`SERVER_URL` + `/`) unless the page sets its own.
- Social data is sent as Open Graph tags: `og:title`, `og:description` and `og:image`.

## Robots and indexing

- `/robots.txt` is built from `APP_ENV`. In `production` it allows crawling, disallows the admin
  (`/admin/` and `/admin$`) and gives the sitemap address `SERVER_URL` + `/sitemap.xml`.
- In `local` and `staging` it disallows all crawling, and every public page carries a `noindex`
  robots directive, like a draft preview does.
- Without `SERVER_URL` the Sitemap line is left out. The file is still served.

## Posts and services

- A post has its own Canonical URL field. Empty means `SERVER_URL` + `/blog/{slug}`.
- A post uses its title, excerpt and featured image when its SEO fields are empty, then the Site
  Settings defaults.
- `/services` uses the SEO values of the CMS page with the slug `services`, then the defaults.
  Its canonical is `SERVER_URL` + `/services`.
- A service has no SEO fields. Its title, summary and image stand in, then the Site Settings
  defaults. Its canonical is `SERVER_URL` + `/services/{slug}`.
- `og:url` is the canonical address, so it is left out when `SERVER_URL` is not set.
