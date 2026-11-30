# Environments and secrets

Three environments use separate values. No value is ever committed.

| Environment | Where values live                          | `APP_ENV`    | Database                   |
| ----------- | ------------------------------------------ | ------------ | -------------------------- |
| local       | `.env` on your machine (ignored by git)    | `local`      | Local or a personal branch |
| staging     | Vercel project settings (staging scope)    | `staging`    | Its own Neon database      |
| production  | Vercel project settings (production scope) | `production` | Its own Neon database      |

Rules:

- Do not share a database or a `PAYLOAD_SECRET` between environments.
- `.env.example` lists names and purpose only. Update it in the same pull request that adds a variable.
- The schema in `src/lib/env.ts` is the source of truth. A test (`tests/unit/docs.spec.ts`) keeps `.env.example` and the table below in step with it.
- Secrets are server only. Never prefix a secret with `NEXT_PUBLIC_`.

## Variables

| Name                    | Required            | Purpose                                                                                        |
| ----------------------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| `APP_ENV`               | yes                 | `local`, `staging` or `production`                                                             |
| `DATABASE_URL`          | yes                 | PostgreSQL connection string                                                                   |
| `PAYLOAD_SECRET`        | yes                 | Signs sessions and tokens. At least 32 characters                                              |
| `SERVER_URL`            | no                  | Public address of the site, for links in emails                                                |
| `TEST_DATABASE_URL`     | no                  | Separate empty database for integration tests                                                  |
| `BLOB_READ_WRITE_TOKEN` | staging, production | Token of the Vercel Blob store for uploaded media. Without it (local only), files stay on disk |
| `CONTACT_DELIVERY_MODE` | no                  | Where an accepted contact message goes: `email`, `stored` or `both`. Empty means `both`        |
| `RESEND_API_KEY`        | no                  | Key of the email provider (Resend) for contact messages. Server only                           |
| `CONTACT_TO_EMAIL`      | no                  | Email address that receives contact messages. Server only                                      |
| `CONTACT_FROM_EMAIL`    | no                  | Sender address of contact emails, from a domain verified in Resend. Server only                |

The three `SMOKE_*` names in `.env.example` belong to the post-deploy smoke test (`pnpm smoke`, see `docs/deployment.md`). The app never reads them, so they are not in the schema. Put them in your local `.env` or in your shell only.

`RESEND_API_KEY` and `CONTACT_TO_EMAIL` are needed to send contact emails (CMS-F09-S06). Without them the app starts and the message is still stored, but each email fails and is logged without the message. `CONTACT_FROM_EMAIL` is the sender and must belong to a domain verified in Resend. Empty uses the shared test sender of Resend, which only reaches the owner of the Resend account.

`SERVER_URL` is an address with no path, such as `https://cms.example.com`, and it must use `https://` in production. Without it, the link in a password reset email is a relative path that does not work from an inbox. It becomes required when email sending is set up for real.

## Startup checks

- The server validates the variables before it starts.
- A missing or invalid variable stops the server with a message that names the variable and the rule. The value is never printed.
  Example: `Invalid environment variables: PAYLOAD_SECRET is required. See .env.example ...`

## If a secret is committed by mistake

1. Treat it as leaked. Rotate it at once at its source (database password, API token, `PAYLOAD_SECRET`).
2. Update the new value in Vercel and in your local `.env`.
3. Remove the secret from git history (for example with `git filter-repo`), force-push the cleaned history, and ask everyone to re-clone.
4. Tell the team what leaked and when it was rotated.

Rotating a `PAYLOAD_SECRET` signs every user out.
