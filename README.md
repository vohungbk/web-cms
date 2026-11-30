# Web CMS

A reusable, CMS-powered business website. Content owners manage pages, blog posts, services and media in a Payload admin, without code changes.

This repository holds the application code. Product and feature docs live in [vohungbk/web-cms-docs](https://github.com/vohungbk/web-cms-docs).

## Status

- The public site (home, about, services, blog, contact and landing pages) and the Payload admin are built.
- Guides: [local setup](#getting-started), [content editing](docs/content-editing.md), [environments and variables](docs/environments.md), [CI, release and deployment](docs/deployment.md), [backup and recovery](docs/backup-recovery.md), [access](docs/access.md), [demo content](docs/demo-seed.md), [logs and alerts](docs/monitoring.md).

## Stack

- Next.js (App Router) and TypeScript
- Payload CMS 3, running inside the same Next.js app
- PostgreSQL (Neon)
- Tailwind CSS, Zod, Vitest, Playwright, ESLint, Prettier
- Vercel (hosting) and Vercel Blob (media)
- pnpm

## Getting started

Prerequisites:

- Node.js `24.22.1` (see `.nvmrc`). With nvm: `nvm use`.
- pnpm `12.15.0`. It is pinned in `packageManager`, so pnpm 10 and newer switch to it by themselves.
- `jq` and Git (the git hooks use `jq`).
- An empty PostgreSQL database that you can reach from your machine. Use one of:
  - A local PostgreSQL server. Create the database with `createdb web_cms`.
  - A personal Neon branch. Never use the staging or production database.

Steps:

1. Clone the repository.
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

One-time setup after cloning:

```bash
make setup
```

This enables the git hooks and installs dependencies. Hooks use `jq`; install it if missing.

## Environment variables

- Names and purpose are in `.env.example`. See [docs/environments.md](docs/environments.md) for local, staging and production values, and what to do if a secret leaks.
- The server checks the variables at startup. A missing variable stops it with a message that names the variable and never shows a value.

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

| Package                    | Installed | Latest  | Reason                                                                                                             |
| -------------------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `payload`, `@payloadcms/*` | 3.91.0    | 3.92.0  | 3.92.0 was published less than 24 hours ago and is blocked by `minimumReleaseAge`. Update after the window passes. |
| `eslint`                   | 9.39.5    | 10.13.0 | `eslint-config-next` plugins (import, react, jsx-a11y) support ESLint up to 9.                                     |
| `typescript`               | 6.0.3     | 7.0.2   | `typescript-eslint` supports TypeScript below 6.1.0.                                                               |
| `graphql`                  | 16.14.2   | 17.0.2  | Payload requires `graphql` `^16.8.1`.                                                                              |
| `@types/node`              | 24.19.2   | 26.6.5  | Types must match the Node runtime (24 LTS).                                                                        |

Known audit findings (`pnpm audit`), with no fix available from us:

- `braces` (high, denial of service on deeply nested patterns). It comes from `sass`, used by the Payload admin at build time. No patched version exists.
- `esbuild` older than 0.25 (moderate, dev server only). It comes from `drizzle-kit` inside `@payloadcms/db-postgres`. It affects local development tooling only.

`dompurify` is overridden to `>=3.4.17` in `pnpm-workspace.yaml` to fix a critical advisory in the Payload admin code editor.

`happy-dom` is overridden to `>=21.0.4` and `undici` 7.x to `^7.30.1` in `pnpm-workspace.yaml` to fix two high advisories. Both come from Payload and Vitest. Remove the overrides when Payload and Vitest ship the patched versions.
