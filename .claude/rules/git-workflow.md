# Git Workflow

## Branch Naming

All feature branches must follow this pattern:

```
<type>/<optional-issue-number>-<description>
```

**Allowed types:** `feat`, `fix`, `hotfix`, `refactor`, `perf`, `test`, `docs`, `chore`, `security`

**Examples:**

- `feat/42-add-feature`
- `fix/broken-link`
- `hotfix/critical-bug`
- `refactor/simplify-logic`
- `security/patch-vulnerability`

**Exempt branches:** `main`, `master`, `develop`, `staging`, `production`

`main` is protected. Never commit or push directly to it, except the one-time bootstrap of an empty repository.

## Commit Message Format

Short and clear. Same rules as CONTRIBUTING.md.

- Subject in the imperative, up to 72 characters, no trailing period: `Add env validation`.
- A Conventional Commits prefix (`feat:`, `fix:`) is optional.
- Add a body only when the reason is not obvious.
- Reference the ticket in the footer: `Refs #315`, or `Closes #315` in the pull request body.
- No emojis in commit messages or code comments.
- One logical change per commit. One commit per step of a ticket is fine.

## Pull Request Requirements

Before opening a PR:

- One pull request per ticket. Open it into `main` and link the ticket with `Closes #<number>`.
- Branch name: `<type>/<ticket>-<description>`, for example `feat/313-app-skeleton`. Use only the allowed types above.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm build` passed, and the spec files added or edited in the change passed. They ran once, in `implement-story`: paste that result. Do not run tests again to open the PR. CI runs the full suite.
- New code has tests. New environment variables are added to `.env.example` and `src/lib/env.ts`.
- Schema changes include a migration (`pnpm migrate:create`) and regenerated types (`pnpm generate:types`).
- Fill the pull request template: acceptance criteria table, impact assessment, evidence.
- The required checks `Checks` and `E2E` must be green before merge.

## Pre-push Checklist

Run before `git push`:

```bash
# Automated by .githooks/pre-push when hooks are enabled (make setup)
pnpm typecheck && pnpm lint && pnpm format:check
```

Enable the git hooks once after cloning:

```bash
make setup  # one-time setup
```

## Force Push Policy

- **Never force push to `main`, `master`, `develop`**
- Force push to feature branches only when necessary (rebasing)
- Always warn collaborators before force pushing a shared branch
- Ask the owner before any push, any change to repository settings (branch protection, secrets) and any creation of cloud resources (Vercel, Neon)
- Never switch the active GitHub account or change git user settings: no `gh auth switch`, `gh auth login` or `git config user.*`. If a command fails because of the account, stop and ask
