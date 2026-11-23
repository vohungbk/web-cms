# SEO defaults and fallbacks

A page uses its own SEO value when it has one. An empty value falls back to the Site Settings
default. If there is no default either, the fallback below applies (CMS-F08 R2).

| Value        | Page value | Site Settings default   | Fallback when both are empty                       |
| ------------ | ---------- | ----------------------- | -------------------------------------------------- |
| Title        | SEO title  | Default SEO title       | Site name (`Web CMS` when the name is empty)       |
| Description  | SEO desc.  | Default SEO description | No description tag                                 |
| Social image | SEO image  | Default social image    | No image tag                                       |
| Canonical    | Canonical  | none                    | Own public URL when `SERVER_URL` is set, else none |

- A deleted SEO image clears itself on the page, so the default social image is used.
- Saving Site Settings refreshes every public page, so new defaults apply on the next render.
- Saving or publishing a page refreshes its public URL, so new values show on the next render.
