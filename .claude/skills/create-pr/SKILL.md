---
name: create-pr
description: Verify the current branch, push it and open a pull request to main using the PR template, for a ticket in vohungbk/web-cms. Use when the user asks to create, open or raise a PR (for example "create PR for #313"); never on its own. Runs the checks, scans for secrets, captures screenshot evidence for UI changes, fills the template from the ticket's acceptance criteria, pushes, and moves the board to In review. Never merges.
argument-hint: <issue-number>
allowed-tools: Bash(gh issue view:*), Bash(gh pr:*), Bash(gh api:*), Bash(gh repo view:*), Bash(lsof:*), Bash(curl:*), Bash(kill:*), Bash(cp:*), Bash(base64:*), Bash(test -f:*), mcp__Claude_Browser__navigate, mcp__Claude_Browser__computer, mcp__Claude_Browser__read_page, mcp__Claude_Browser__find, mcp__Claude_Browser__resize_window, mcp__Claude_Browser__tabs_context, Bash(git status), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git rev-parse:*), Bash(git merge-base:*), Bash(git ls-remote:*), Bash(git push -u origin:*), Bash(pnpm build), Bash(pnpm lint), Bash(pnpm typecheck), Bash(pnpm format:check), Bash(pnpm test), Bash(pnpm test:e2e), Bash(pnpm dev:*), Bash(pnpm audit:*), Bash(pnpm outdated:*), Bash(.claude/skills/implement-story/scripts/set-board-status.sh:*), mcp__ccd_pr__get_status, mcp__ccd_pr__bind_pr, Read, Write
---

Create a pull request for ticket: $ARGUMENTS

Run this only because the user asked for it. Pushing is outward-facing.

## When to use

- The user asks to create, open or raise a pull request for a ticket, usually after `implement-story` and their review.
- The work is committed on a branch named `<type>/<issue>-<slug>`.

## When not to use

- The code is not written yet: use `implement-story`.
- There are uncommitted changes the user has not decided on. Ask first.
- The user only wants a description text: load `pr-description` directly.

## Rules that always apply

- Use the active `gh` account. Never run `gh auth switch`, `gh auth login` or change git user settings. If a command fails because of the account (403, 404, "must be a collaborator"), stop and tell the user.
- Base branch is `main`. Never force push. Never enable auto-merge. Never merge the pull request.
- Never read `.env`. Never put secrets, personal data or build output in the diff, the PR body or a screenshot.
- Screenshots are never committed to the PR branch.
- This skill never edits code.

## Steps

1. **Check the branch.**
   - `git branch --show-current` must not be `main`. `git status --short` must be clean. If there are uncommitted changes, ask the user.
   - `git ls-remote --heads origin main` must show a `main`. If the remote has no `main` yet, stop: the first commit has to be pushed to `main` by the user first.
   - Look at `git log --oneline main..HEAD`. If it holds commits that belong to other tickets (a stacked branch whose dependency is not merged), stop and ask the user which base to use: `main` (the PR then shows the earlier commits too) or the dependency branch.

2. **Check what was verified.** Show every exit code you ran. If any is not 0, stop. Do not open the PR.
   - `git status --short` is clean: everything that was verified is committed.
   - Nothing changed since the verification in `implement-story`. If code changed after it, stop and tell the user, who sends the work back to `implement-story`. Do not edit code here.
   - When the diff touches `src/collections/**`, `src/payload.config.ts` or `src/migrations/**`: check a migration exists for the schema change and `src/payload-types.ts` is regenerated and committed.
   - `pnpm typecheck`, `pnpm lint` and `pnpm format:check` run in the push hook (step 7). A failure there means the push did not happen.

3. **Run the security scan** from `.claude/rules/web-security.md`:
   - The grep for secrets on the diff: `git diff main...HEAD | grep -nEi "(api_key|secret|password|token)[a-z_]*\s*[:=]\s*['\"][^'\"]{16,}"`. Report file and line only, never the value.
   - `pnpm audit --audit-level critical`. Also run `pnpm audit` and compare the findings with the "Known audit findings" in `README.md`.
   - Stop on any hardcoded secret, any critical finding, or any high finding that is not listed in the README. Findings already listed there are reported but do not block.
   - Confirm: no `.env` file or build output in `git diff main...HEAD --name-only`; new env variables are in `.env.example` and `src/lib/env.ts`; new collections and endpoints have explicit access control; new external input has a Zod schema; no real personal data in fixtures or screenshots.

4. **Read the ticket**: `gh issue view <number> --repo vohungbk/web-cms`. Copy every AC row verbatim.

6. **Fill the template.** Load the `pr-description` skill and fill `.github/PULL_REQUEST_TEMPLATE.md`:
   - `Closes #<number>`.
   - AC table with status (Pass / Fail / Block / Skip / Not run). Each status must match what was really run.
   - Impact assessment from the actual diff (`git diff main...HEAD`).
   - Evidence section: copy the command, exit code and counts from `implement-story`. For UI changes add the uploaded image links, each named for the AC it supports. For no visible change write `n/a: no visible change`. If something could not be captured write `Not captured: <reason>`.
   - When dependencies changed, add the package table: package, installed, latest (from `pnpm outdated`), status (latest or held back with reason).
   - Note any new migration, new environment variable, or held-back package.
   - Bug Fix Analysis only for `fix` branches.

7. **Push and create the PR.**
   - `git push -u origin <branch>` (never force push). The `.githooks/pre-push` hook runs typecheck, lint and format check, so a failure there means the push did not happen. Fix and retry.
   - `gh pr create --base <base> --title "<title>" --body-file <file>`.
   - Title follows `.claude/rules/git-workflow.md`: short, imperative, no emojis, for example `Scaffold Next.js and Payload app`.
   - Write the body file in the scratchpad directory, not in the repo.
   - End the body with the attribution line the session requires for pull requests, if any.


9. **Bind the PR** with the ccd_pr tools if available (`get_status`, then `bind_pr` if the PR is not reported). Report the PR link, the CI checks that will run, and what is not verified yet.

## Output

- The PR link, base branch and board status.
- The AC table as written in the PR.
