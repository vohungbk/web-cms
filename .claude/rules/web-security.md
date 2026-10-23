# Security Rules

Web application: Next.js (App Router) and Payload CMS 3 in one app, PostgreSQL (Neon), Vercel Blob, Resend (later), hosted on Vercel.

## Credentials & Session Storage

- Payload manages sessions with HTTP-only cookies. Do not store tokens in `localStorage` or `sessionStorage`.
- Never read or print a real secret. Use `.env.example` for names, never `.env`.
- Never log tokens, session IDs, passwords, connection strings or API keys, not even partly masked.
- Credentials must never appear in source code, logs, error messages shown to users, URLs, query strings, commits or chat.
- Error messages about config or the database name the variable or the host only, never the value. See `src/lib/env.ts` and `src/lib/database.ts`.

## Secrets Management

- Flow: local `.env` (ignored by git) or Vercel project settings (staging, production) -> `src/lib/env.ts` (Zod validation at startup) -> typed `getEnv()`.
- `src/lib/env.ts` is the only place that reads `process.env` for app config. Add every new variable to the schema and to `.env.example` in the same change.
- Secrets are server only. Never prefix a secret with `NEXT_PUBLIC_`. Never import `src/lib/env.ts` into a client component.
- Staging, preview and production use different databases and different `PAYLOAD_SECRET` values.
- If a secret is committed by mistake: stop, tell the user, rotate it, then remove it from history. See `docs/environments.md`.

## Transport Security

- All external calls use HTTPS. Vercel serves staging and previews over HTTPS.
- Do not disable certificate validation. Any exception must be narrow and explained in the code.

## Input Validation

Treat all external input as untrusted:

- Validate request bodies, query strings and form data on the server with Zod. Client validation is for usability only.
- Use Payload field validation and access control for CMS data. Every collection and global defines `access` explicitly. Do not leave write access open.
- Database access goes through Payload (Drizzle). Never build SQL by string concatenation. If raw SQL is unavoidable, use parameters.
- React escapes output by default. Do not use `dangerouslySetInnerHTML` with CMS or user content unless it is sanitized.
- File uploads: allow only listed types and sizes. Media is stored in Vercel Blob, not on local disk.
- Contact form and other public endpoints need spam protection (honeypot or rate limit) when they are built.

## Logging

- Never log credentials, session tokens, full connection strings or personal data (names, emails, phone numbers, messages).
- Server logs must not leak stack traces to the browser. Show a friendly error page.

## Pre-commit Security Checklist

Before every commit, verify:

- [ ] No hardcoded secrets in source (API keys, passwords, tokens, connection strings with passwords)
- [ ] Secrets are read through `getEnv()` and stay on the server
- [ ] No sensitive data in logs or error messages
- [ ] New env variables are in `.env.example` and `src/lib/env.ts`, with no value in the example file
- [ ] New collections, endpoints and server actions check access and validate input with Zod
- [ ] No `NEXT_PUBLIC_` variable holds a secret

## Security Scan

Run before opening a PR:

```bash
pnpm audit --audit-level critical
git diff --cached | grep -nEi "(api_key|secret|password|token)[a-z_]*\s*[:=]\s*['\"][^'\"]{16,}" || echo "no obvious secrets in staged changes"
```

Known audit findings that have no fix are tracked in the README. Report any new high or critical finding to the user.
