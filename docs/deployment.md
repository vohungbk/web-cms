# CI and staging

## Continuous integration

Workflow: `.github/workflows/ci.yml`. It runs on every pull request and on every push to `main`.

| Job      | Steps                                                                    |
| -------- | ------------------------------------------------------------------------ |
| `Checks` | type check, lint, format check, unit and integration tests, build, audit |
| `E2E`    | migrations, Playwright tests against the dev server                      |

- Both jobs use a throwaway PostgreSQL service container and a random `PAYLOAD_SECRET`. No real secret is used in CI.
- `pnpm audit` fails the job only on critical findings. High findings are tracked in the README.
- Action versions are updated by Dependabot.

### Block the merge when a check fails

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
   - Build: `pnpm migrate && pnpm build` (runs pending migrations, then builds)
4. Project settings, General: set Node.js Version to `24.x`.
5. Project settings, Git: Production Branch is `main`. Until a real production site exists (feature CMS-F13), this Vercel "Production" environment is our staging.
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
