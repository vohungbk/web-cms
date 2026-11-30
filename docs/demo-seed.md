# Demo content

`pnpm seed:demo` fills the site with a complete demo website for **Northstar Digital Studio**, a fictional digital product and web development studio. Use it to show the CMS as a finished business website. Everything it creates is demo content: the people, clients, testimonials and results are fictional and say so on the site.

## Run it

1. Set up the project and run `pnpm migrate` (see the README).
2. Run:

```bash
pnpm seed:demo
```

3. Run `pnpm dev` and open the site. The Home page, About, Services, Projects, Blog and Contact are ready.

It uses the Payload Local API, so it needs no admin login. It reads the same `.env` as the app and needs no new variables:

| Variable                | Needed for the seed                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `APP_ENV`               | `local` or `staging`. The seed stops when it is `production`.                            |
| `DATABASE_URL`          | The database to fill. Use a dedicated demo database, never a shared one.                 |
| `PAYLOAD_SECRET`        | Required by the app, as always.                                                          |
| `BLOB_READ_WRITE_TOKEN` | Staging only (required by the app there). Images are stored in Vercel Blob. Local: disk. |

## Safe to run again

The seed is idempotent. Each record has a fixed slug (or file name), and a second run updates that record instead of adding a new one. Running it ten times leaves one copy of everything.

| Command                                  | What it does                                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm seed:demo`                         | Create or update the demo content.                                                                                |
| `pnpm seed:demo --reset`                 | Delete the demo records and demo images, then create them again. Your own content is not touched.                 |
| `pnpm seed:demo --replace-site-settings` | Also replace Site Settings. Without it, Site Settings that already have another site name are left as they are.   |
| `pnpm seed:demo --force`                 | Overwrite records that use a demo slug but were not created by the seed. Use it only when you accept losing them. |

How the seed tells demo content from yours:

- Demo pages, posts, projects, services and categories are the ones with the slugs listed below. The seed only reads and writes those.
- Demo images all have a file name that starts with `northstar-`.
- On a site that has no demo images yet, the seed stops before changing anything if a demo slug is already used (for example you already have a page `about`). It lists the clashes. Choose another slug for your page, or use `--force`.

## What is created

| Type            | Content                                                                                                                                                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pages (4)       | `home`, `about`, `services`, `privacy`. All published, with SEO title, description and image. Home has the hero, introduction, services, why choose us, process, three demo testimonials and the latest posts. About has the story, mission, principles, capabilities and four fictional team members.                               |
| Services (6)    | `web-development`, `saas-product-development`, `ui-ux-design`, `cms-and-headless-cms-solutions`, `api-and-backend-engineering`, `technical-consulting`. Each has problems solved, deliverables, process and a link to Contact.                                                                                                       |
| Projects (6)    | `fintech-saas-dashboard`, `healthcare-appointment-platform`, `ecommerce-storefront`, `real-estate-listing-platform`, `logistics-management-system`, `corporate-website-and-cms`. Each has an industry category, challenge, solution with key features, technologies, a cover, two gallery images, illustrative results and SEO.      |
| Posts (8)       | Eight articles of about 500 to 700 words, published between March and November 2026, each with a category, author name, cover image and SEO. Their slugs follow the titles.                                                                                                                                                          |
| Categories (10) | Six industries (for projects) and four topics (Engineering, Product & UX, CMS & Content, Strategy).                                                                                                                                                                                                                                  |
| Media (42)      | Logo, social sharing image, three Home images, the About image, four team portraits, six service images, 18 project images and eight blog covers, each with alt text.                                                                                                                                                                |
| Site Settings   | Site name, tagline, logo, contact email `hello@example.com`, footer with a fictional demo office address and links, contact call to action, default SEO values and social image. The Portfolio template is selected so that the contact call to action closes every page. Sections Services, Projects, Testimonials and Blog are on. |

The menu shows Home, About, Services, Blog, Projects and Contact. The Home page lists the featured projects and the latest three posts from the real records.

## Images

No image is downloaded. The seed draws every image itself (`scripts/demo/images.ts`) as an abstract illustration made of simple shapes. This avoids licence questions and broken external links, and the result is the same on every run. They are demo assets, not client screenshots or photographs. The filenames are descriptive (for example `northstar-project-fintech-dashboard-cover.jpg`) and each has alt text. Images are 1600 x 900 JPEG (team portraits 800 x 600, the logo is a PNG), all well below the 5 MB limit.

## Sign in to the admin

Open `/admin` and sign in with the account you created for your own environment. The seed does not create a user and never sets a password. On a new database, the first visit to `/admin` asks you to create the first user: use a fake email and a strong password. Never write these values in the repository.

## Replace the demo with your own content

1. Open Site Settings and change the site name, tagline, logo, contact details, footer and default SEO values.
2. Edit the pages, services, projects and posts in the admin, or unpublish and delete them. Replace the demo images in Media (they start with `northstar-`).
3. The demo is not needed for a real site. Do not run `pnpm seed:demo` on a database that holds real content.
4. To remove only the demo content, run `pnpm seed:demo --reset`, then delete the recreated records in the admin. Or restore a clean database.

## Limits to know

- Posts have categories but no tags, and the author is a text field, because the CMS has neither. The topics are shown as categories.
- Services have no SEO fields. Their page title and description come from the service title and summary.
- The headings and form labels of the Contact page are fixed in the code. Its email comes from Site Settings and the demo office address is in the footer.
- The `privacy` page is sample text, not legal advice. Replace it before using the site for a real business.
- Lists in page and service text are shown without bullets by the public site, so the seed writes list items as separate lines that start with a marker. Lists in posts and projects use real lists.
- Search engines are told not to index any environment except production (`robots.txt` disallows everything otherwise). Seed with `APP_ENV=staging` or `local`.

## Make the demo public

1. Create a dedicated database for the demo (a Neon branch or project) and a Vercel Blob store. Use values that no other environment uses.
2. In Vercel, create a project for the demo and set `APP_ENV`, `DATABASE_URL`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN` and `SERVER_URL` (the public address). See [environments](environments.md).
3. Run `pnpm migrate` against that database, then `pnpm seed:demo` from your machine with the same values in a local `.env` and `APP_ENV=staging`.
4. Deploy and open the address. Create the first admin user at `/admin`.

Creating the Vercel project, the database and the Blob store changes cloud resources, so it needs the owner's approval.
