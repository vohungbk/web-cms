# CI, release and deployment

## Continuous integration

Workflow: `.github/workflows/ci.yml`. It runs on every pull request and on every push to `main`.

| Job      | Steps                                                                    |
| -------- | ------------------------------------------------------------------------ |
| `Checks` | type check, lint, format check, unit and integration tests, build, audit |
| `E2E`    | migrations, Playwright tests against the dev server                      |

- Both jobs use a throwaway PostgreSQL service container and a random `PAYLOAD_SECRET`. No real secret is used in CI.
- `pnpm audit` fails the job only on critical findings. High findings are tracked in the README.
- Action versions are updated by Dependabot.

### Release gate

One command runs every gate in order and stops at the first failure:

```bash
pnpm release:check   # typecheck, lint, format check, tests, build
```

- A release is built only when this passes. If any gate fails, do not deploy.
- Vercel enforces part of it by itself: the build command is `pnpm typecheck && pnpm lint && pnpm migrate && pnpm build`. When type check or lint fails, the build fails and the deployment is marked as failed. If a bad version still reaches production, roll back (see Roll back below).
- Tests and the audit run in CI on every pull request. Merge only when `Checks` and `E2E` are green.
- GitHub branch protection cannot be turned on for this repository on the current plan (GitHub asks for Pro), so the merge rule above is a team rule, not a technical block.
- The build runs on the pinned Node and pnpm versions (`.nvmrc`, `engines`, `packageManager`) and installs from the lockfile, the same as Vercel.

### Block the merge when a check fails (needs GitHub Pro or a public repository)

The checks only block a merge when they are required on `main`. Set this once, after the workflow has run at least once so the check names exist:

- GitHub: Settings, Branches, Branch protection rule for `main`.
- Require a pull request before merging.
- Require status checks to pass: `Checks` and `E2E`.
- Require branches to be up to date before merging.

Command line (needs admin rights on the repository):

```bash
gh api -X PUT repos/vohungbk/web-cms/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["Checks", "E2E"] },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null
}
JSON
```

## Staging and preview deployments (Vercel)

Goal: `main` deploys to staging automatically, and every pull request gets a preview URL. Both are served over HTTPS by Vercel.

### One-time setup

1. Create a Neon project with two branches or databases: one for staging (`main` of the project) and one used as the base for previews.
2. In Vercel, choose Add New Project and import `vohungbk/web-cms`.
3. Framework preset: Next.js. The build settings come from `vercel.json`:
   - Install: `pnpm install --frozen-lockfile`
   - Build: `pnpm typecheck && pnpm lint && pnpm migrate && pnpm build` (checks, runs pending migrations, then builds)
4. Project settings, General: set Node.js Version to `24.x`.
5. Project settings, Git: Production Branch is `main`. The Vercel "Production" environment of this project is staging. The real production site is a second project (see Production below).
6. Add environment variables (Settings, Environment Variables). Names and rules are in `docs/environments.md`.

| Variable         | Production scope (staging site) | Preview scope (pull requests)      |
| ---------------- | ------------------------------- | ---------------------------------- |
| `APP_ENV`        | `staging`                       | `staging`                          |
| `DATABASE_URL`   | Neon staging database           | Neon preview branch, never staging |
| `PAYLOAD_SECRET` | a unique random value           | a different unique random value    |

Generate each secret with `openssl rand -hex 32`. Paste it into Vercel only. Do not store it in git or chat.

7. Optional: install the Neon integration for Vercel so each preview deployment gets its own database branch.

### How it behaves

- Push to `main` (merged pull request): Vercel builds and updates the staging URL.
- Open or update a pull request: Vercel builds a preview and comments the URL on the pull request.
- Previews must not use the staging database, because `pnpm migrate` runs during the build.

### Verify

- Open the staging URL. It must load over `https://`, show the home page, and `/admin` must show the sign-in page.
- Open a pull request. A preview URL must appear and load.

## Production

Production is a second Vercel project from the same repository, with its own Neon database. Staging keeps deploying from `main`. Production deploys only from the `production` branch, so nothing reaches it by accident.

### One-time setup

1. Neon: create a separate production database. Never reuse the staging or preview database.
2. Vercel: create a second project from `vohungbk/web-cms`. The build settings come from `vercel.json`. Set Node.js Version to `24.x` and Production Branch to `production`.
3. Add a production domain to that project. Vercel serves it over HTTPS and renews the certificate.
4. Vercel, Environment Variables: set the values below for the Production scope. Generate `PAYLOAD_SECRET` with `openssl rand -hex 32` and paste it into Vercel only.

| Variable                | Production value                                   |
| ----------------------- | -------------------------------------------------- |
| `APP_ENV`               | `production`                                       |
| `DATABASE_URL`          | Neon production database                           |
| `PAYLOAD_SECRET`        | a unique random value, different from staging      |
| `BLOB_READ_WRITE_TOKEN` | token of the production Vercel Blob store          |
| `SERVER_URL`            | the production address, starting with `https://`   |
| Contact email variables | see `docs/environments.md`, production values only |

5. If a required variable is missing or invalid, the server stops at startup and the log names the variable, never the value.

### Release to production

1. Merge the pull request into `main`. Staging deploys.
2. Run `pnpm release:check` on `main`, then the smoke test on staging.
3. Review access with the checklist in `docs/access.md`.
4. Move the `production` branch to that commit (`git push origin main:production`). Ask the owner first: this is the release.
5. Run the smoke test on the production address.

## Smoke test after a deploy

The smoke test checks a site that is already deployed. It starts no server and does not touch the database directly.

What it checks:

- The home page loads and the sitemap is served (which reads the database).
- The sign-in form shows at `/admin/login` and an administrator can sign in.
- An administrator publishes a page, a visitor opens it, then the page is deleted.

Run it after every deploy:

```bash
SMOKE_BASE_URL=https://<site> SMOKE_ADMIN_EMAIL=<admin email> SMOKE_ADMIN_PASSWORD=<password> pnpm smoke
```

- Use one dedicated administrator account for the smoke test on each environment. Create it yourself in the admin. Remove it, or change its password, when it is no longer needed.
- Put the values in your shell or local `.env`. Never write them in a file that is committed, and never paste them in chat.
- The run records no trace, video or screenshot, so the sign-in form values are never saved.
- If any check fails, treat the deploy as failed: redeploy the previous deployment in Vercel and fix the problem before you try again.

## Deploy

1. Merge the pull request into `main`. Both `Checks` and `E2E` must be green.
2. Vercel builds `main` for staging. The build runs `pnpm typecheck`, `pnpm lint`, `pnpm migrate` and `pnpm build`, in that order.
3. Open the staging address and run the smoke test (see Smoke test after a deploy).
4. Release to production as described in Release to production.
5. Run the smoke test on the production address.

The build runs `pnpm migrate` against the database of that environment before it builds. The migration therefore changes the database even if a later step of the build fails.

## Roll back

Rolling back means serving an earlier deployment again. Use it when a deployment is bad: the smoke test fails, pages break, or sign-in fails.

1. Open the project in Vercel. In the Production Deployment tile, click Instant Rollback. (Or open Deployments, click the menu of the deployment row and choose Instant Rollback.)
2. Choose the deployment to go back to and click Continue. On the Hobby plan only the previous deployment is available. On Pro and Enterprise you can choose another one with Choose another deployment.
3. Check the listed domains and click Confirm Rollback.
4. Run the smoke test on the address.

What a rollback does and does not do:

- It serves the earlier deployment again. It does not rebuild.
- It does not change environment variables or the database. Migrations that already ran stay in place.
- Until you undo it, new pushes to the production branch do not go live. To go forward again, click Manage in the Production Deployment tile, select a deployment and confirm. Or run `vercel promote <deployment url>`.
- A deployment that was deleted cannot be rolled back to.

Write migrations so that the earlier version of the app still works with the new schema: add columns and tables first, remove old ones in a later release. If a migration itself must be undone, run `pnpm migrate:down` against that database by hand, and only after you have a recovery point (see `docs/backup-recovery.md`).

After a failed deployment, look at the Production Deployment tile in Vercel. If it still shows the version you expect, nothing needs to be rolled back. If it shows the failed one, roll back.
