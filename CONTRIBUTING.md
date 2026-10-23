# Contributing

## Branches

- `main` is protected. No direct pushes. Changes go through a pull request.
- Use short-lived branches. Merge within a few days.
- Name: `<type>/<ticket>-<short-name>`, for example `feat/313-app-skeleton`.
- Types: `feat`, `fix`, `hotfix`, `refactor`, `perf`, `test`, `docs`, `chore`, `security`. The checkout hook warns on other names.

## Commits

- One logical change per commit. Keep the subject short, in the imperative: `Add env validation`.
- Subject up to 72 characters. No trailing period.
- Add a body only when the reason is not obvious.
- Do not use emojis in commit messages or code comments.
- Never commit secrets, `.env` files, or tokens. See the env rules below.

## Pull requests

- One pull request per ticket.
- Title: short and clear. Body: what changed, how it was tested, and `Closes #<ticket>`.
- Required checks must pass before merge: type check, lint, tests, build.
- Keep the pull request small. Link the acceptance criteria it covers.
- Squash merge into `main`.

## Before you open a pull request

Run these locally (available after issue #313):

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Environment and secrets

- `.env.example` lists variable names and purpose only. It has no values.
- Real values stay in `.env` (local) or in the Vercel project settings (staging, production).
- If a secret is committed by mistake: rotate it at once, then remove it from history, and tell the team.

## Types

- Types come from the Payload schema (`pnpm generate:types`). Do not write duplicates by hand.

## Dependencies

- Use the latest stable version of every package. No alpha, beta, rc or canary.
- If the latest version is not compatible, use the newest one that works and record it in the README table.
