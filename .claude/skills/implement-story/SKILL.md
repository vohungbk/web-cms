---
name: implement-story
description: Implement one GitHub story ticket end to end. Use when the user gives a ticket number or URL from vohungbk/web-cms (for example "implement #313") and wants the code written on a branch, verified, and put up as a pull request that links the ticket. Reads the ticket's acceptance criteria and test scenarios, moves the board status, and stops for approval before pushing.
argument-hint: <issue-number>
---

# Implement Story

Turn one story ticket into a verified branch and a pull request. The ticket is the contract: its acceptance criteria (AC) say what to build, and its test scenarios say how it is checked.

## When to use

- The user names a story ticket and asks to implement, build or work on it.
- The ticket has an acceptance criteria table and a test scenarios table.

## When not to use

- Only tests are needed for a ticket: use `write-tests-from-scenarios`.
- The ticket has no acceptance criteria, or the request is a bug report or a question. Ask the user first.
- The work is a parent feature ticket (for example #319). Implement its stories one by one instead.

## Rules that always apply

- Use the active `gh` account. Never run `gh auth switch`, `gh auth login` or change git user settings. If a command fails because of the account, stop and ask.
- One ticket, one branch, one pull request. Never commit or push to `main`.
- Ask the user before pushing, before opening the pull request, before changing repository settings and before creating cloud resources (Vercel, Neon).
- Never put real tokens or passwords in files, logs, commits or chat.
- Follow `CLAUDE.md` and `.claude/rules/*`. Do not build anything outside the ticket's scope.

## Steps

### 1. Read the ticket

```bash
gh issue view <n> --repo vohungbk/web-cms --json number,title,body,labels,milestone,state
```

- Extract the AC table (IDs like `PLT-F01-S02-AC01`), the test scenarios table, the dependency, and the spec link.
- If the body links a spec section (`R3`, `E2`), read it in `vohungbk/web-cms-docs` when the AC is unclear.
- Check the dependency story is done (merged or present on the base branch). If not, tell the user and stop.
- If the ticket is closed, has no AC, or the AC conflict with each other, stop and ask.

### 2. Plan, briefly

Before code, write a short plan in chat:

- One line per AC: what will be built or changed, and how it will be verified.
- Anything unclear, any package that may be held back, any step that needs approval.

Ask clarifying questions only when the ticket cannot be implemented without the answer.

### 3. Move the board to "In progress"

```bash
.claude/skills/implement-story/scripts/set-board-status.sh <n> "In progress"
```

If the script fails (account, scope, issue not on the board), report it and continue. Do not work around it by switching accounts.

### 4. Create the branch

Branch from up-to-date `main`: `<type>/<n>-<slug>`.

- Types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`, `security`.
- Example: `feat/313-app-skeleton`.

```bash
git switch main && git pull --ff-only   # skip the pull if there is no remote main yet
git switch -c <type>/<n>-<slug>
```

If the story depends on an unmerged branch, branch from that one and say so in the pull request.

### 5. Implement

- Work AC by AC. Keep commits small and short: `Add env validation`, with `Refs #<n>` in the body.
- Write tests for new code. Use `write-tests-from-scenarios` to turn the ticket's scenarios into Vitest or Playwright tests, and add edge cases (happy path plus at least two edge cases per behavior).
- Use the latest stable version of any package you add (`pnpm add <pkg>@latest`). If it is not compatible, use the newest that works and note it for the pull request table.
- Schema change: add a migration (`pnpm migrate:create`) and run `pnpm generate:types`.
- New environment variable: add it to `.env.example` and `src/lib/env.ts`.

### 6. Verify

Run, from the repo root, and keep the real output:

```bash
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

Add `pnpm test:e2e` when the change affects pages or the admin, and `pnpm audit --audit-level critical`.

- Check each AC against the running result. Mark each: Pass, Fail, Block, Skip or Not run.
- If something fails or cannot be run, say so. Do not report it as done.

### 7. Prepare the pull request

Fill `.github/PULL_REQUEST_TEMPLATE.md`:

- `Closes #<n>`.
- The AC table copied from the ticket, with the real status of each AC.
- Impact assessment, tests added, and the command results.
- A package table when dependencies changed: package, installed, latest, status (latest or held back with reason).

Save the body to a temporary file outside the repo (for example the scratchpad).

### 8. Ask, then push and open the pull request

Ask the user for approval to push and open the pull request. When approved:

```bash
git push -u origin <branch>
gh pr create --base main --head <branch> --title "<short title>" --body-file <file>
.claude/skills/implement-story/scripts/set-board-status.sh <n> "In review"
```

The commit and pull request text has no emojis. Do not merge the pull request. The user reviews and merges.

### 9. Report

Give the user:

- The pull request link and the branch.
- The AC table with status.
- The real output summary of typecheck, lint, tests and build.
- Anything held back, failed, skipped or left for a follow-up.

After the user merges, set the board to "Done" if the board did not do it by itself:

```bash
.claude/skills/implement-story/scripts/set-board-status.sh <n> "Done"
```

## Board statuses

`Backlog`, `Ready`, `In progress`, `In review`, `Done`. The helper script validates the name, looks up the board and field IDs by name, and supports `--dry-run`.

| Moment                          | Status        |
| ------------------------------- | ------------- |
| Starting work on the ticket     | `In progress` |
| Pull request opened             | `In review`   |
| Pull request merged by the user | `Done`        |
