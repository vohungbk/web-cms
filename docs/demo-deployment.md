# Public demo: deploy runbook

Steps to put the Northstar Digital Studio demo online. Every step that creates a cloud resource (Neon, Vercel, Vercel Blob) needs the owner's approval. No value below is a real secret: set them in Vercel and in your local `.env` only.

## Decisions

- The demo is its own Vercel project, its own Neon database and its own Blob store. Never reuse staging, production or a personal database.
- `APP_ENV=staging` for the demo. The seed refuses `production`, and search engines are not told to index a `staging` site (`robots.txt` disallows all). This is right for a portfolio demo that is shown by link.
- The seed never runs during a build. `vercel.json` runs `pnpm typecheck`, `pnpm lint`, `pnpm migrate` and `pnpm build` only. Run the seed by hand, once.
- The build runs `pnpm migrate` on every deployment, preview included. A preview must have its own `DATABASE_URL` (a Neon branch), never the demo database.

## Steps

1. **Database.** In Neon, create a project for the demo. Keep two connection strings:
   - Direct (no pooler) for `pnpm migrate` and `pnpm seed:demo`.
   - Pooled (host has `-pooler`) for the running site on Vercel, so serverless functions do not exhaust connections.
2. **Blob store.** In Vercel, create a Blob store for the demo and copy its read-write token.
3. **Vercel project.** Import `vohungbk/web-cms`. Settings come from `vercel.json`. Set Node.js Version to `24.x`. Production Branch: `main`.
4. **Environment variables** (Production scope):

   | Variable                | Value                                                       |
   | ----------------------- | ----------------------------------------------------------- |
   | `APP_ENV`               | `staging`                                                   |
   | `DATABASE_URL`          | Neon pooled connection string of the demo database          |
   | `PAYLOAD_SECRET`        | `openssl rand -hex 32`, unique to this project              |
   | `BLOB_READ_WRITE_TOKEN` | token of the demo Blob store                                |
   | `SERVER_URL`            | the public address, for example `https://<name>.vercel.app` |
   | `CONTACT_DELIVERY_MODE` | `stored` (messages are saved, no email needed)              |
   | Resend variables        | optional. Without a verified domain, leave them out         |

   Preview scope: a different `DATABASE_URL` (Neon branch) and a different `PAYLOAD_SECRET`.

5. **Migrate and seed from your machine.** Put the demo values in a local `.env` (ignored by git), with the direct connection string and `APP_ENV=staging`:

   ```bash
   pnpm migrate
   ```

   ```bash
   pnpm seed:demo
   ```

   The seed is safe to run again (see `docs/demo-seed.md`). It writes images to the Blob store.

6. **Deploy.** Push to `main` or click Redeploy in Vercel. The build runs migrations again; with nothing pending it changes nothing.
7. **First administrator.** Open `<site>/admin`. On an empty database it asks you to create the first user. Choose the role Administrator, a real email and a strong password. Do not write them in the repository or in chat. The seed creates no user.
8. **Editor check (optional).** In Users, create an Editor. Sign in as that editor in a private window: Users and Site Settings must not be available.
9. **Verify.** Run the smoke test with a dedicated administrator (see `docs/deployment.md`):

   ```bash
   SMOKE_BASE_URL=https://<site> SMOKE_ADMIN_EMAIL=<email> SMOKE_ADMIN_PASSWORD=<password> pnpm smoke
   ```

   Then open by hand: Home, About, Services (list and a detail page), Projects, Blog, Contact (send a test message), `/sitemap.xml`, `/robots.txt`. Check that images load and that the response headers include `X-Content-Type-Options` and `Strict-Transport-Security`.

## Troubleshooting

| Symptom                                                   | Cause and fix                                                                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Build or start fails with `Invalid environment variables` | The message names the variable. Set it in Vercel and redeploy.                                                                    |
| `BLOB_READ_WRITE_TOKEN is required`                       | Staging and production need the Blob token, because the Vercel disk is temporary.                                                 |
| `pnpm migrate` hangs or fails on a pooled URL             | Run it with the direct (non-pooler) connection string.                                                                            |
| Pages show the error page after deploy                    | The startup log shows `Cannot connect to the database at <host> (<code>)`. Check `DATABASE_URL` and that the database is running. |
| `pnpm seed:demo` stops with a clash list                  | A demo slug already exists and was not created by the seed. Rename your page or use `--force` (it overwrites).                    |
| `pnpm seed:demo` says production is refused               | `APP_ENV` is `production`. Use `staging` for the demo.                                                                            |
| Images are broken after the seed                          | The Blob token in the local `.env` and in Vercel must be the same store. Run `pnpm seed:demo` again.                              |

## Backup and recovery

See `docs/backup-recovery.md`. For the demo, the seed can rebuild all content: `pnpm seed:demo --reset` deletes only demo records and recreates them. Changes an editor made to demo records are lost by `--reset`.

## GitHub Actions

The workflow `.github/workflows/ci.yml` is kept as it is. At the time of writing, the free-tier Actions quota of the repository is used up, so the `Checks` and `E2E` jobs do not run. This is a billing limit, not a code failure. Until the quota returns, run `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm build` locally and record the result in the pull request. Do not report CI as passed when it did not run.
