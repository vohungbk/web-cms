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
- **Failure limit.** If the same check, test or command still fails after 2 retries (3 failed runs in total), stop. Do not go on with a loop of probe, fix and rerun. A diagnostic run and a fix attempt each count as one run. Tell the user what failed, the last error, what each run tried, the likely cause and the options (drop or skip the test with a note, change the plan, or ask for help). Then wait. A problem in the environment (database down, wrong `gh` account, server killed) is not retried: stop at the first failure and tell the user.

## Steps

1. **Check the branch.**
   - `git branch --show-current` must not be `main`. `git status --short` must be clean. If there are uncommitted changes, ask the user.
   - `git ls-remote --heads origin main` must show a `main`. If the remote has no `main` yet, stop: the first commit has to be pushed to `main` by the user first.
   - Look at `git log --oneline main..HEAD`. If it holds commits that belong to other tickets (a stacked branch whose dependency is not merged), stop and ask the user which base to use: `main` (the PR then shows the earlier commits too) or the dependency branch.

2. **Check what was verified.** Do not run the tests again here. They ran in `implement-story` (only the affected ones), the push hook does not run them, and CI runs the full suite. Show every exit code you ran. If any is not 0, stop. Do not open the PR. Do not loop on a failing check: the failure limit above applies.
   - `git status --short` is clean: everything that was verified is committed.
   - Nothing changed since the last run of the affected tests (no code or test file edited after it). If something did change, run only the tests that change affects, as in `implement-story` step 6.
   - When the diff touches `src/collections/**`, `src/payload.config.ts` or `src/migrations/**`: check a migration exists for the schema change and `src/payload-types.ts` is regenerated and committed.
   - `pnpm typecheck`, `pnpm lint` and `pnpm format:check` run in the push hook (step 7). A failure there means the push did not happen.

3. **Run the security scan** from `.claude/rules/web-security.md`:
   - The grep for secrets on the diff: `git diff main...HEAD | grep -nEi "(api_key|secret|password|token)[a-z_]*\s*[:=]\s*['\"][^'\"]{16,}"`. Report file and line only, never the value.
   - `pnpm audit --audit-level critical`. Also run `pnpm audit` and compare the findings with the "Known audit findings" in `README.md`.
   - Stop on any hardcoded secret, any critical finding, or any high finding that is not listed in the README. Findings already listed there are reported but do not block.
   - Confirm: no `.env` file or build output in `git diff main...HEAD --name-only`; new env variables are in `.env.example` and `src/lib/env.ts`; new collections and endpoints have explicit access control; new external input has a Zod schema; no real personal data in tests, fixtures or screenshots.

4. **Read the ticket**: `gh issue view <number> --repo vohungbk/web-cms`. Copy every AC row verbatim.

5. **Capture screenshot evidence** (see the section below). Skip it, and say so, when the diff has no UI change.

6. **Fill the template.** Load the `pr-description` skill and fill `.github/PULL_REQUEST_TEMPLATE.md`:
   - `Closes #<number>`.
   - AC table with status (Pass / Fail / Block / Skip / Not run). Each status must match what was really run.
   - Impact assessment from the actual diff (`git diff main...HEAD`).
   - Verification checklist: tick only what was run (typecheck, lint, format, test, build, e2e, secrets, `.env.example`, migration and types, held-back packages).
   - Evidence section: the test report summary from the run in `implement-story` (command, exit code, how many files and tests ran). Say that only the affected tests ran locally and that CI runs the full suite. For UI changes add the uploaded image links, each named for the AC it supports. For no visible change write `n/a: no visible change`. If something could not be captured write `Not captured: <reason>`.
   - When dependencies changed, add the package table: package, installed, latest (from `pnpm outdated`), status (latest or held back with reason).
   - Note any new migration, new environment variable, or held-back package.
   - Bug Fix Analysis only for `fix` branches.
   - Do not tick "All tests pass in CI" yet.

7. **Push and create the PR.**
   - `git push -u origin <branch>` (never force push). The `.githooks/pre-push` hook runs typecheck, lint and format check (not the tests), so a failure there means the push did not happen. Fix and retry.
   - `gh pr create --base <base> --title "<title>" --body-file <file>`.
   - Title follows `.claude/rules/git-workflow.md`: short, imperative, no emojis, for example `Scaffold Next.js and Payload app`.
   - Write the body file in the scratchpad directory, not in the repo.
   - End the body with the attribution line the session requires for pull requests, if any.

8. **Update the board** to `In review`:

   ```bash
   .claude/skills/implement-story/scripts/set-board-status.sh <n> "In review"
   ```

   If it fails, report it and continue.

9. **Bind the PR** with the ccd_pr tools if available (`get_status`, then `bind_pr` if the PR is not reported). Report the PR link, the CI checks that will run (`Checks`, `E2E`), and what is not verified yet.

## Screenshot evidence

Do this after step 2 is green, and only for a diff that changes UI (`src/app/**`, `globals.css`, components). Docs, test-only, API-only and config-only diffs skip it. For API-only changes put request and response examples (status code and body, fake data) in the Evidence section instead.

1. **Pick the screens.** From the diff and the ACs, list the routes and states worth showing (for example home page, empty state, validation error, admin sign-in). At most 6 screenshots, each tied to an AC.
2. **Start the app.** Check `lsof -i :3000`. If another process owns it, do not stop it; use `pnpm dev --port 3100`. Run `pnpm dev` in the background and confirm `curl` returns HTTP 200 on the root URL. If the page reads data, PostgreSQL must be running and migrated. If not, ask the user.
3. **Capture** with the built-in browser (`mcp__Claude_Browser__*`):
   - Navigate to the page and take a `computer` `screenshot` at `scale: 1`. The tool result names the saved file path. Copy it with `cp` into the scratchpad directory as `<n>-<short-name>.jpg`.
   - Use a desktop viewport (about 1280 wide). Add one narrow shot (375) only when the change is about responsive layout.
   - Do not create admin users or type passwords. If a page needs a signed-in user, ask the user to sign in in the browser pane, then continue.
4. **Check each image before it leaves the machine.** Read the saved file. Drop any shot that shows a token, a connection string, a real email or name, or anything outside local fake data.
5. **Upload.** Run `gh repo view vohungbk/web-cms --json visibility`. If the repo is public, ask the user before uploading any image. Screenshots go to a dedicated branch `pr-evidence`, never into the PR branch or the working tree:
   - Create the branch once if missing: `gh api repos/vohungbk/web-cms/git/refs -f ref=refs/heads/pr-evidence -f sha=$(git rev-parse origin/main)`.
   - For each image, write a JSON body (`message`, base64 `content`, `branch: pr-evidence`) in the scratchpad and run `gh api -X PUT repos/vohungbk/web-cms/contents/<branch-with-slashes-as-dashes>/<file> --input <body.json>`.
   - Embed with `![<screen> - <state>](https://github.com/vohungbk/web-cms/blob/pr-evidence/<branch-dashes>/<file>?raw=true)`.
   - Vercel may build a preview for the `pr-evidence` branch. This is harmless.
6. **Stop the dev server.** Find the process you started with `lsof -ti :<port>`, check it is this repo's `next dev`, then `kill <pid>`. Do not use `pkill` by name, because other projects may run the same command.
7. If a screenshot cannot be captured or uploaded, write `Not captured: <reason>`. Never invent or reuse an image from another change.

## Output

- The PR link, base branch and board status.
- Every verification command with its exit code, and anything that was Not run or skipped.
- The AC table as written in the PR.
- What is not verified yet (CI on GitHub, the Vercel preview).
