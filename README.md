<div align="center">

# Web CMS

**A full-stack, CMS-powered business website built with Next.js, Payload CMS, PostgreSQL, and TypeScript.**

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Payload CMS 3](https://img.shields.io/badge/Payload_CMS-3-0F0F0F)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[Repository](https://github.com/vohungbk/web-cms) · Live demo: not published yet ([how to deploy it](docs/demo-deployment.md))

</div>

![Web CMS: the Northstar Digital Studio demo homepage](docs/screenshots/homepage.png)

## Overview

Web CMS is a ready-to-run business website with a content admin built in. Editors change pages, blog posts, services, projects and media in the Payload admin at `/admin`. They do not need a developer for day-to-day content work.

- **Who it is for:** small businesses, agencies and studios that need a fast marketing site, a blog and a portfolio that their own team can edit.
- **What it solves:** content changes without code changes, with roles, drafts and SEO fields included.
- **Why this architecture:** Payload runs inside the same Next.js app. There is one codebase, one deployment and one database. The public site is rendered on the server from the CMS data.

The repository includes a complete demo site for **Northstar Digital Studio**, a fictional digital product studio. All people, clients and results in the demo are fictional. See [Demo content](#demo-content).

Guides: [local setup](#getting-started), [architecture](docs/architecture.md), [content editing](docs/content-editing.md), [environments and variables](docs/environments.md), [CI, release and deployment](docs/deployment.md), [public demo runbook](docs/demo-deployment.md), [backup and recovery](docs/backup-recovery.md), [access](docs/access.md), [demo content](docs/demo-seed.md), [logs and alerts](docs/monitoring.md), [GitHub repository settings](docs/github-repository-settings.md).

## Key features

- **Dynamic CMS pages** by slug, with a menu, `sitemap.xml` and `robots.txt`.
- **Block-based page builder.** Blocks: hero, rich text, image with text, services list, featured posts, call to action, testimonials, skills, experience and contact details.
- **Blog** with categories, cover image, author name and publish date.
- **Services** and **projects (portfolio)** as separate collections. Projects have categories, technologies, a gallery and results, and the project list can be filtered.
- **Media library** with alt text. Files go to Vercel Blob when a token is set, and to local disk otherwise.
- **SEO fields** (title, description, image) on pages, posts and projects, plus default values in Site Settings.
- **Administrator and Editor roles.** An Editor manages content and media. Only an Administrator manages users, Site Settings and contact messages. See [docs/access.md](docs/access.md).
- **Draft and publish** for pages, posts and projects. Only published content is public.
- **Contact form** with server validation, a honeypot, rate limiting and a stored message. Delivery by email through Resend is optional.
- **Responsive frontend** in Tailwind CSS with design tokens.

## Tech stack

Versions come from `package.json`.

| Area                | Technology                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Frontend            | Next.js 16.4.6 (App Router, React Server Components), React 19.3.1, TypeScript 6.0.3                         |
| Backend / CMS       | Payload CMS 3.92.1 with the Lexical rich text editor, inside the Next.js app                                 |
| Database            | PostgreSQL through `@payloadcms/db-postgres`, with committed migrations; Neon for hosting                    |
| Styling             | Tailwind CSS 4.3, Inter font (`@fontsource-variable/inter`)                                                  |
| Media storage       | Vercel Blob (`@payloadcms/storage-vercel-blob`); local disk when no token is set; Sharp for image processing |
| Email               | Resend (HTTP API), used for contact messages                                                                 |
| Validation          | Zod 4                                                                                                        |
| Testing and tooling | Vitest 5, Playwright 1.64, ESLint 9, Prettier 3, pnpm 12.15.0, Node.js 24.22.1                               |
| Hosting             | Vercel (staging from `main`, a preview for each pull request)                                                |

## Screenshots

All screenshots come from the running application with the demo content, in a local environment. The demo images are abstract illustrations drawn by the seed script, not photographs.

### Public website

![Homepage](docs/screenshots/homepage.png)

_Homepage: hero, introduction and sections that editors build from blocks._

![Responsive homepage on desktop, tablet and mobile](docs/screenshots/responsive-homepage.png)

_The same page at 1440, 768 and 390 pixels wide. The menu becomes a button on small screens._

![Services](docs/screenshots/services.png)

_Services list, read from the Services collection._

![Projects](docs/screenshots/projects.png)

_Portfolio list with filters by industry and technology._

![Project detail](docs/screenshots/project-detail.png)

_A project page with summary, technologies and cover image._

![Blog](docs/screenshots/blog.png)

_Blog list with cover images and publish dates._

![Blog article](docs/screenshots/blog-detail.png)

_A blog article with title, date, author and cover image._

![Contact](docs/screenshots/contact.png)

_Contact page with the contact form._

### CMS administration

![Payload CMS dashboard](docs/screenshots/cms-dashboard.png)

_Payload admin dashboard: collections (Users, Pages, Posts, Services, Categories, Media, Projects, Contact submissions) and the Site Settings global._

![Page builder in the Payload admin](docs/screenshots/cms-page-builder.png)

_The Home page in the editor: its layout is a list of blocks (hero, rich text, services list, image with text, testimonials, featured blog posts) that editors reorder and edit, with SEO fields below._

## Architecture

Payload CMS is not a separate service. It runs inside the Next.js application, so the public site and the admin share one deployment. See [docs/architecture.md](docs/architecture.md) for the diagram and the main flows.

- **Inside the Next.js app:** public pages (`src/app/(frontend)`), the Payload admin and API (`src/app/(payload)`), the collections and access rules, and the contact form handler.
- **External services:** PostgreSQL (Neon) for content, Vercel Blob for uploaded media, Resend for contact email, and Vercel for hosting.
- The public site reads content through the Payload Local API on the server. Only published content is shown.
- `src/lib/env.ts` is the one place that reads environment variables. It checks them with Zod at startup.
- Every collection defines `access` rules. Schema changes always come with a migration.

## Getting started

Prerequisites:

- Node.js `24.22.1` (see `.nvmrc`). With nvm: `nvm use`.
- pnpm `12.15.0`. It is pinned in `packageManager`, so pnpm 10 and newer switch to it by themselves.
- `jq` and Git (the git hooks use `jq`).
- An empty PostgreSQL database that you can reach from your machine. Use one of:
  - A local PostgreSQL server. Create the database with `createdb web_cms`.
  - A personal Neon branch. Never use the staging or production database.

Steps:

1. Clone the repository: `git clone https://github.com/vohungbk/web-cms.git`, then `cd web-cms`.
2. Run `make setup`. It enables the git hooks and installs dependencies.
3. Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.
   - `APP_ENV`: `local`.
   - `DATABASE_URL`: your PostgreSQL connection string, for example `postgresql://<user>@localhost:5432/web_cms`.
   - `PAYLOAD_SECRET`: a long random string. Create one with `openssl rand -hex 32`.
   - The other variables are optional locally. See [docs/environments.md](docs/environments.md).
4. Run `pnpm migrate` to create the database tables.
5. Run `pnpm dev`.
6. Open `http://localhost:3000` for the site and `http://localhost:3000/admin` for the admin.
   The first visit to the admin asks you to create the first user. Use a fake email and a strong password.

You are done when the home page loads and you can sign in at `/admin`.

Run the checks and tests:

- `pnpm typecheck`, `pnpm lint` and `pnpm format:check` check the code.
- `pnpm test` runs the unit tests. Integration tests need `TEST_DATABASE_URL` set to a separate empty database.
- For the first end-to-end run, install the browsers with `pnpm exec playwright install chromium firefox webkit`, then run `pnpm test:e2e`.

Common problems:

| Problem                                                                  | What to do                                                                                            |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| The server stops with `Invalid environment variables: ... is required`   | The message names the variable. Add it to `.env`. See [docs/environments.md](docs/environments.md).   |
| The server stops with `Cannot connect to the database at host:5432/name` | Start PostgreSQL, check `DATABASE_URL`, and run `pnpm migrate`. The message never shows the password. |
| Pages fail with an error about missing tables                            | Run `pnpm migrate`.                                                                                   |
| Port 3000 is busy                                                        | Run `pnpm dev --port 3100`. For end-to-end tests set `PORT=3100`.                                     |
| The build fails with a `Turbopack` error that mentions a source map      | Delete the `.next` folder and build again.                                                            |

## Commands

| Command               | What it does                                 |
| --------------------- | -------------------------------------------- |
| `pnpm dev`            | Start the dev server                         |
| `pnpm build`          | Production build                             |
| `pnpm start`          | Run the production build                     |
| `pnpm typecheck`      | TypeScript check                             |
| `pnpm lint`           | ESLint                                       |
| `pnpm format`         | Format with Prettier                         |
| `pnpm format:check`   | Check formatting                             |
| `pnpm test`           | Unit tests (Vitest)                          |
| `pnpm test:e2e`       | End-to-end tests (Playwright)                |
| `pnpm generate:types` | Generate `src/payload-types.ts` from the CMS |
| `pnpm seed:demo`      | Fill an empty site with the demo content     |

## Claude Code harness

This repo is set up for Claude Code. A new session loads `CLAUDE.md` and the rules it imports.

- `CLAUDE.md`: stack, commands, golden rules.
- `.claude/rules/`: git workflow, web security, TypeScript standards, definition of done.
- `.claude/settings.json`: allowed and denied commands, and hooks.
- `.claude/hooks/`: format and type check after edits; secret scan before `git commit`.
- `.githooks/`: branch name warning on checkout; type check, lint, format check and tests before push.
- `.claude/bin/`: the one-time setup script, run through `make setup`.

Project skills in `.claude/skills/`:

| Skill                        | Use it when                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `implement-story`            | You want a story ticket built: it plans first, waits for `approve`, then builds, verifies and prepares the PR |
| `create-pr`                  | You reviewed the work and want it pushed and opened as a PR: checks, secret scan, evidence, template          |
| `write-tests-from-scenarios` | You want Vitest and Playwright tests from a ticket's test scenarios                                           |

Example prompts: "Use implement-story on #314", "Use create-pr for #314" and "Use write-tests-from-scenarios for #315". `implement-story` stops after the plan and writes no code until you type `approve`. All skills ask before pushing and never switch the GitHub account. Details are in each `SKILL.md`.

## Environment variables

`.env.example` is the source of truth: it lists names and purpose only, never values. Copy it to `.env` (ignored by git). The server checks the variables at startup. A missing variable stops it with a message that names the variable and never shows a value. Details for local, staging and production, and what to do if a secret leaks, are in [docs/environments.md](docs/environments.md).

| Variable                                                      | Needed                       | Purpose                                              |
| ------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------- |
| `APP_ENV`                                                     | Always                       | `local`, `staging` or `production`                   |
| `DATABASE_URL`                                                | Always                       | PostgreSQL connection string                         |
| `PAYLOAD_SECRET`                                              | Always                       | Signs sessions and tokens, at least 32 characters    |
| `SERVER_URL`                                                  | Optional                     | Public address of the site, used for links           |
| `BLOB_READ_WRITE_TOKEN`                                       | Staging and production       | Vercel Blob store for uploaded media                 |
| `CONTACT_DELIVERY_MODE`                                       | Optional                     | `email`, `stored` or `both` (default `both`)         |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`    | Optional, for email delivery | Resend key, recipient and sender of contact messages |
| `TEST_DATABASE_URL`                                           | Optional                     | Separate empty database for integration tests        |
| `SMOKE_BASE_URL`, `SMOKE_ADMIN_EMAIL`, `SMOKE_ADMIN_PASSWORD` | Optional, `pnpm smoke` only  | Post-deploy smoke test. Not read by the app          |

## Database

- The app connects to PostgreSQL with `DATABASE_URL`. It checks the connection when the server starts.
- If the database is down, the server stops with a message like `Cannot connect to the database at host:5432/name (ECONNREFUSED)`. The message never shows the user, password or connection string.
- Schema changes use migrations. Automatic schema push is off.

| Command                      | What it does                                        |
| ---------------------------- | --------------------------------------------------- |
| `pnpm migrate:create <name>` | Create a migration from the current CMS schema      |
| `pnpm migrate`               | Run pending migrations                              |
| `pnpm migrate:status`        | Show which migrations ran                           |
| `pnpm migrate:down`          | Roll back the latest batch                          |
| `pnpm generate:types`        | Generate `src/payload-types.ts` from the CMS schema |

- Commit the migration files in `src/migrations` and the generated `src/payload-types.ts`. Do not edit `src/payload-types.ts` by hand.
- After you change a collection: run `pnpm migrate:create <name>`, then `pnpm migrate`, then `pnpm generate:types`.
- Integration tests that need a real database run when `TEST_DATABASE_URL` is set. Use a separate empty database for it.

For the first end-to-end run, install the browsers with `pnpm exec playwright install chromium firefox webkit`.
To use an installed Chrome instead, set `PLAYWRIGHT_CHANNEL=chrome`.
If port 3000 is busy, set `PORT`, for example `PORT=3100 pnpm test:e2e`.

## Demo content

`pnpm seed:demo` fills an empty site with the **Northstar Digital Studio** demo: 4 pages (home, about, services, privacy), 6 services, 6 projects, 8 blog posts, 10 categories, 42 images and the Site Settings. The images are drawn by the script, so no file is downloaded.

- It uses the Payload Local API, so it needs no admin login and creates no user.
- It is idempotent: each record has a fixed slug or file name, and a second run updates it instead of adding a copy.
- `pnpm seed:demo --reset` deletes only the demo records and images, then creates them again. Your own content is not touched.
- It refuses to run when `APP_ENV` is `production`. Use a dedicated demo database, never a shared one.

Full details: [docs/demo-seed.md](docs/demo-seed.md).

## Deployment

The intended setup is one Vercel project for the Next.js and Payload app, a Neon PostgreSQL database, a Vercel Blob store, and Resend for contact email (optional).

| Service     | Responsibility                                                                        |
| ----------- | ------------------------------------------------------------------------------------- |
| Vercel      | Builds and hosts the app. `main` deploys to staging; each pull request gets a preview |
| Neon        | PostgreSQL database for all content                                                   |
| Vercel Blob | Uploaded media in staging and production                                              |
| Resend      | Sends contact messages by email when configured                                       |

The build command in `vercel.json` is `pnpm typecheck && pnpm lint && pnpm migrate && pnpm build`, so migrations run on every deployment. The demo seed never runs during a build. Steps: [docs/deployment.md](docs/deployment.md) and [docs/demo-deployment.md](docs/demo-deployment.md).

No live demo URL has been published or verified yet, so none is listed here.

## Project structure

```
src/
  app/(frontend)/   public site (pages, blog, projects, services, contact)
  app/(payload)/    Payload admin and API routes (generated, do not edit by hand)
  collections/      Payload collections (pages, posts, projects, services, media, users, ...)
  globals/          Site Settings
  blocks/           page builder blocks
  components/       React components for the public site and admin fields
  lib/              env, database, contact form, email and other server helpers
  migrations/       generated database migrations (committed)
  payload-types.ts  generated types
scripts/            demo seed and performance scripts
tests/              unit, integration (Vitest) and end-to-end (Playwright) tests
docs/               guides, architecture, screenshots
```

## Supported browsers

The public site supports the latest two versions of these browsers (PUB-F10-S09). The list is the `browserslist` field in `package.json`.

- Desktop: Chrome, Edge, Firefox and Safari.
- Mobile: Chrome on Android and Safari on iOS.

Playwright ships one version of each browser per release, so the end-to-end smoke test (`tests/e2e/public-browsers.e2e.spec.ts`) checks the current version only. Edge runs on CI only.

## Workflow

- Work on a short-lived branch. Open a pull request into `main`.
- One pull request per ticket. Link the ticket with `Closes #<number>`.
- See [CONTRIBUTING.md](CONTRIBUTING.md) for branch, commit and pull request rules.

## CI and deployment

- GitHub Actions runs type check, lint, format check, tests, build and end-to-end tests on every pull request. A failing check blocks the merge once the checks are required on `main`.
- `main` deploys to staging on Vercel and each pull request gets a preview. Setup steps are in [docs/deployment.md](docs/deployment.md).

## Keeping dependencies fresh

- Dependabot opens weekly pull requests. Minor and patch updates are grouped. Each major update gets its own pull request.
- To check by hand: `pnpm outdated`.
- pnpm 12 blocks packages published in the last 24 hours (`minimumReleaseAge`). We keep this supply-chain protection on.
- Any package held back from its latest version is listed below with the reason. Remove the row when the hold ends.

| Package       | Installed | Latest  | Reason                                                                         |
| ------------- | --------- | ------- | ------------------------------------------------------------------------------ |
| `eslint`      | 9.39.5    | 10.13.0 | `eslint-config-next` plugins (import, react, jsx-a11y) support ESLint up to 9. |
| `typescript`  | 6.0.3     | 7.0.2   | `typescript-eslint` supports TypeScript below 6.1.0.                           |
| `graphql`     | 16.14.2   | 17.0.2  | Payload requires `graphql` `^16.8.1`.                                          |
| `@types/node` | 24.19.2   | 26.6.5  | Types must match the Node runtime (24 LTS).                                    |

Known audit findings (`pnpm audit`), with no fix available from us:

- `braces` (high, denial of service on deeply nested patterns). It comes from `sass`, used by the Payload admin at build time. No patched version exists.
- `esbuild` older than 0.25 (moderate, dev server only). It comes from `drizzle-kit` inside `@payloadcms/db-postgres`. It affects local development tooling only.

`dompurify` is overridden to `>=3.4.17` in `pnpm-workspace.yaml` to fix a critical advisory in the Payload admin code editor.

`happy-dom` is overridden to `>=21.0.4` and `undici` 7.x to `^7.30.1` in `pnpm-workspace.yaml` to fix two high advisories. Both come from Payload and Vitest. Remove the overrides when Payload and Vitest ship the patched versions.

## License

This project is licensed under the [MIT License](LICENSE). Copyright (c) 2026 Hung Vo. Third-party dependencies keep their own licenses.
