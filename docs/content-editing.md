# Content editing guide

For administrators. You manage the site in the admin, with no code changes.

## Sign in

1. Open `/admin` on the site, for example `https://<site>/admin`.
2. Enter your email and password, then click Login.
3. After repeated failed sign-ins the account is locked for a short time. Wait, then try again.
4. To leave, open the account menu and sign out. A session also ends by itself after a period of no use.

If you forgot your password, use the link on the sign-in page. The email needs email sending to be set up (see `docs/environments.md`).

## How publishing works

- **Pages** and **Posts** have a draft state. Save Draft keeps your work private. Publish makes it public. The button reads Publish or Publish changes.
- To take a page or post offline, open the `...` menu of the editor and choose Unpublish, then Confirm. The old address then shows a not-found page.
- **Services** and **Categories** have no draft. A saved service is public at once.
- Delete is permanent. There is no trash. Payload asks you to confirm first.
- Preview opens the last saved draft in the public layout. Save first, because Preview does not show unsaved edits.
- Another administrator who opens an item you are editing sees it read-only until you are idle for 5 minutes.
- A change shows on the public site within a moment of saving. Reload the page if it looks old.

## Pages

Open Pages in the left menu, then Create New.

| Field          | Rule                                                                                                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title          | Required.                                                                                                                                                                                         |
| Slug           | Required and unique. Lowercase letters, numbers and single hyphens, for example `about-us`. The reserved words `admin`, `api`, `blog`, `contact`, `sitemap.xml` and `robots.txt` are not allowed. |
| Featured image | Optional. Pick from Media.                                                                                                                                                                        |
| Layout         | The content blocks of the page (see below).                                                                                                                                                       |
| SEO            | Optional SEO title (up to 60 characters), SEO description (up to 160), canonical URL and SEO image. An empty field uses the default from Site Settings.                                           |

Changing the slug of a published page changes its address. The old address shows a not-found page.

### Blocks

Click Add Block, pick a type, fill it in. Drag the handle to reorder. A page can have up to 30 blocks.

| Block               | Use it for                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Hero                | Page heading (up to 100 characters), subheading (up to 250) and a button (label up to 50).                               |
| Rich text           | Formatted text.                                                                                                          |
| Image with text     | A picture next to a heading and text. The image is required.                                                             |
| Services list       | Your services, in sort order. Choose All services or Featured services.                                                  |
| Featured blog posts | The latest 3 published posts.                                                                                            |
| Call to action      | A short message and a button.                                                                                            |
| Testimonials        | Customer quotes with name, an optional role or company and an optional photo.                                            |
| Skills              | Skills in named groups, for the Profile page. Each group has a name and a list of skills.                                |
| Experience          | Work history for the Profile page: role, organization, dates (or Present), description. The newest entry is shown first. |
| Contact details     | The email and phone from Site Settings. It has no fields of its own.                                                     |

Required fields in a block must be filled before you can publish. The form shows what is missing.

Four slugs have a special role: `home` is shown at `/`, and `about`, `landing` and `services` get their own layout. The Contact page and the blog list are fixed pages of the site and are not edited here.

## Posts

Open Posts, then Create New.

| Field          | Rule                                                                 |
| -------------- | -------------------------------------------------------------------- |
| Title          | Required.                                                            |
| Slug           | Required and unique among posts. Same format as pages.               |
| Excerpt        | Required. Up to 300 characters. Shown in lists.                      |
| Content        | Required to publish. A draft may leave it empty.                     |
| Featured image | Optional.                                                            |
| Author         | Optional. Up to 80 characters.                                       |
| Categories     | Optional. Zero, one or many.                                         |
| Published date | Set at the first publish. You can edit it.                           |
| SEO            | Optional. Empty fields use the title, excerpt and image of the post. |

Deleting a category removes it from its posts. The posts stay.

## Services

Open Services, then Create New.

| Field         | Rule                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| Title         | Required.                                                                                |
| Slug          | Required and unique among services.                                                      |
| Summary       | Required. Up to 300 characters. Shown in lists.                                          |
| Description   | Optional formatted text.                                                                 |
| Icon or image | Optional. Pick from Media.                                                               |
| Sort order    | A number. The lowest number shows first. Services with the same number follow the title. |
| Featured      | Tick to mark a service as featured.                                                      |

## Profile page

The Profile page is a normal page with the slug `profile`, shown at `/profile`. It is only public while the Profile section is on (Site Settings, Sections). Build it with a Hero (name as the heading, headline as the subheading, photo as the image and the contact button), a Rich text block for the biography, and the Skills and Experience blocks. The Skills and Experience blocks are hidden while the Profile section is off.

## Projects

Projects show on the site only when the Projects section is on (Site Settings, Sections). Open Projects, then Create New. A project has a draft state like a post: only published projects are public.

| Field               | Rule                                                                      |
| ------------------- | ------------------------------------------------------------------------- |
| Title               | Required.                                                                 |
| Slug                | Required and unique among projects. The project is at `/projects/<slug>`. |
| Summary             | Required. Up to 300 characters. Shown on the card.                        |
| Cover image         | Optional. Pick from Media. A card without one keeps its layout.           |
| Featured            | Featured projects come first in the list and show on the Home page.       |
| Categories          | Optional. Visitors can filter the list by category.                       |
| Technologies        | Optional. Shown as tags. Visitors can filter the list by technology.      |
| Challenge, Solution | Formatted text. Required to publish.                                      |
| Outcome             | Optional formatted text. Left out of the page when empty.                 |
| Gallery             | Optional images from Media. The alt text comes from Media.                |
| Live demo, Source   | Optional web links. They open in a new tab.                               |
| SEO                 | Optional. Empty values use the title, the summary and the cover image.    |

The address `/projects` belongs to the project list. Do not give a page the slug `projects`: the list is shown instead of that page.

## Media

Open Media to browse, upload, edit or delete files.

- Allowed types: JPEG, PNG, WebP, AVIF and GIF. SVG is not allowed.
- Largest file: 5 MB. A larger or wrong-type file is rejected before it is stored.
- Alt text is required, up to 150 characters. It describes the image for people who cannot see it.
- Caption is optional.
- You can also upload while you pick an image inside a page, post or service.
- If you delete an image that a page, post or service uses, that field is cleared and the item shows without an image.

## Site Settings

Open Site Settings (one record, it cannot be created or deleted).

| Field                                                   | Rule                                                                                                                                            |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Site name                                               | Required. Up to 80 characters.                                                                                                                  |
| Tagline                                                 | Optional. Up to 120 characters.                                                                                                                 |
| Logo                                                    | Optional. Pick from Media.                                                                                                                      |
| Contact call to action (Portfolio site)                 | Heading, text and button label of the band at the bottom of every page except Contact. The button opens Contact. An empty label hides the band. |
| Contact email and phone                                 | Optional. Shown in the footer and by the Contact details block. The phone is up to 30 characters.                                               |
| Footer content                                          | Formatted text and links. Links are web addresses only.                                                                                         |
| Social links                                            | Add a row for each network: platform and URL. Both are required.                                                                                |
| Default social image, default SEO title and description | Used by pages without their own SEO values.                                                                                                     |

Click Save. Another administrator who is editing Site Settings blocks your save until they are idle for 5 minutes.

## Contact submissions

Messages from the public Contact form appear in Contact submissions when storing is on (see `CONTACT_DELIVERY_MODE` in `docs/environments.md`). You cannot create or edit them, but you can delete one. Records older than 12 months are removed when a new one is stored.

## Publish a page and a post: a short walk-through

1. Open Pages, click Create New. Enter a title and a slug. Add a Hero block with a heading. Click Publish.
2. Open the address `/<slug>` in a new window. The page shows.
3. Open Posts, click Create New. Enter a title, a slug, an excerpt and some content. Click Publish.
4. Open `/blog`. The post is listed. Click it to read it.
5. To remove either one, Unpublish it from the `...` menu and confirm.
