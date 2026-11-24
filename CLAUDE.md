# Project: Web CMS

This file is auto-loaded at the start of every Claude Code session.

A reusable, CMS-powered business website with a Payload admin. This repo holds the application code. Product docs and tickets: `vohungbk/web-cms-docs` (docs) and GitHub issues in `vohungbk/web-cms`.

## Golden Rules

1. **One ticket, one branch, one pull request.** Work on a short-lived branch (`<type>/<ticket>-<name>`), open a PR into protected `main` with `Closes #<n>`. Never commit or push to `main`. Ask the user before any push, any repository-settings change, and any cloud resource (Vercel, Neon).
2. **Secrets never leave the environment.** Never put a real token or password in files, logs, commits, tests or chat. Read config only through `getEnv()` in `src/lib/env.ts`. Add every new variable to `.env.example` (name and purpose only) and to the Zod schema together.
3. **The CMS schema is the source of truth for types.** Types come from `pnpm generate:types`. No hand-written duplicates. A schema change always comes with a migration (`pnpm migrate:create`).
4. **Prove it before saying done.** Run typecheck, lint, tests and build, and report the real output. Say plainly what failed or was skipped. Use the latest stable version of every dependency; list any held-back package in the README.

## Stack

- Next.js (App Router) and TypeScript (strict), React Server Components by default
- Payload CMS 3 inside the same Next.js app (admin at `/admin`)
- PostgreSQL (Neon) through `@payloadcms/db-postgres`
- Tailwind CSS 4 with Figma design tokens in `src/app/(frontend)/globals.css`; Inter font
- Zod for validation; Vitest and Playwright for tests; ESLint and Prettier
- pnpm 12 and Node 24 LTS, both pinned (`packageManager`, `engines`, `.nvmrc`)
- Hosting: Vercel (staging from `main`, preview per PR); media in Vercel Blob; email with Resend later

## Commands

```bash
pnpm install            # install (lockfile is committed)
pnpm dev                # dev server, http://localhost:3000 and /admin
pnpm typecheck          # tsc --noEmit
pnpm lint               # ESLint
pnpm format             # Prettier (write)
pnpm format:check       # Prettier (check)
pnpm test               # Vitest: unit and integration
pnpm test:e2e           # Playwright (needs a migrated database)
pnpm build              # production build (runs the same checks CI runs)
pnpm migrate            # run pending DB migrations
pnpm migrate:create <n> # create a migration from the CMS schema
pnpm migrate:status     # list migrations
pnpm generate:types     # regenerate src/payload-types.ts
pnpm outdated           # dependency freshness
```

Checks (run in `implement-story` step 6): `pnpm typecheck && pnpm lint && pnpm format:check && pnpm build`. Tests run once, there, and only the spec files added or edited in the change, named one by one: `pnpm test <file> <file>` and `pnpm test:e2e <file> <file>`. Never `--changed main` or `--only-changed=main`: they pull in unrelated specs. Nothing else runs tests: not `create-pr`, not the push hook. CI runs the full suite.

Local setup, environment variables and database: see `README.md` and `docs/environments.md`. CI and Vercel: `docs/deployment.md`.

## Project Layout

- `src/app/(frontend)/` public site; `src/app/(payload)/` admin and API (generated parts: do not hand-edit)
- `src/collections/` Payload collections; `src/lib/` env and database helpers; `src/migrations/` generated, committed
- `tests/unit`, `tests/integration` (Vitest), `tests/e2e` (Playwright)
- `.claude/rules/` project rules, `.claude/hooks/` Claude hooks, `.claude/bin/` setup script, `.githooks/` git hooks

## Imported Rules

@AGENTS.md
@.claude/rules/git-workflow.md
@.claude/rules/web-security.md
@.claude/rules/typescript-standards.md
@.claude/rules/definition-of-done.md

## Workflow

- Read the ticket first: `gh issue view <n> --repo vohungbk/web-cms` (acceptance criteria and test scenarios are in the body).
- Explain your reasoning briefly before writing code. Write tests for new code.
- Use `/code-review` before committing.
- Create feature branches: `<type>/<ticket>-<slug>`, for example `feat/313-app-skeleton`.
- Commit messages: short, imperative, no emojis. See `.claude/rules/git-workflow.md`.
- Use the active `gh` account. Never run `gh auth switch`, `gh auth login` or change git user settings. If a command fails because of the account, stop and ask.
- Scope: the foundation (PLT-F01) comes first. Do not build content features (pages, blog, forms, SEO, blocks) until their tickets are picked up.

## Project Skills

The skills live in `.claude/skills/`. Each `SKILL.md` has a "When to use" section.

| Skill                        | Use when                                                                                        | Result                                                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `implement-story`            | The user gives a story ticket and wants it built: "implement #313"                              | A plan against the AC, then (after you type `approve`) branch, code, tests, verified checks, dev server to review, PR that links the ticket, board status updated |
| `create-pr`                  | The user asks to open a PR for a ticket, after they reviewed the work                           | Re-verified checks, secret scan, screenshot evidence for UI changes, push, PR from the template, board set to `In review`                                         |
| `write-tests-from-scenarios` | The user wants tests from a ticket's test scenarios, or `implement-story` reaches its test step | Vitest and Playwright tests, a coverage matrix of AC to test                                                                                                      |

Board status moves with the work: `In progress` when work starts, `In review` when the PR opens, `Done` after the user merges. The helper is `.claude/skills/implement-story/scripts/set-board-status.sh <issue> "<status>"` (supports `--dry-run`).

## Out-of-scope for Claude

- Changing repository settings, branch protection, Vercel or Neon without the user's approval
- Reading, printing or editing real `.env` files or secrets
- Force-pushing, rewriting shared history, or pushing to `main`
- Creating accounts, or entering credentials into any service
- Adding pre-release (alpha, beta, rc, canary) dependencies
