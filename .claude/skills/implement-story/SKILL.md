---
name: implement-story
description: Read a GitHub story ticket from vohungbk/web-cms, plan against its acceptance criteria, and implement it after the user types approve. Use when the user gives a ticket number or URL (for example "implement #313"). Plans first and stops at a hard gate, then implements on a branch, verifies, starts the dev server for review, and prepares the pull request. Does not commit or push unless asked.
argument-hint: <issue-number or issue URL>
allowed-tools: Bash(gh issue view:*), Bash(git status), Bash(git branch:*), Bash(git switch:*), Bash(git pull:*), Bash(git log:*), Bash(git diff:*), Read, Grep, Glob, Edit, Write, Bash(pnpm install), Bash(pnpm build), Bash(pnpm lint), Bash(pnpm typecheck), Bash(pnpm format), Bash(pnpm format:check), Bash(pnpm test), Bash(pnpm test:e2e), Bash(pnpm dev:*), Bash(pnpm migrate:status), Bash(pnpm generate:types), Bash(pnpm audit:*), Bash(test -f:*), Bash(lsof:*), Bash(curl:*), Bash(kill:*), Bash(.claude/skills/implement-story/scripts/set-board-status.sh:*)
---

Implement ticket: $ARGUMENTS

The ticket already has acceptance criteria (AC). Do not rewrite stories or ACs.

## When to use

- The user names a story ticket and asks to implement, build or work on it.
- The ticket has an AC table and a test scenarios table.

## When not to use

- Only tests are needed for a ticket: use `write-tests-from-scenarios`.
- The ticket has no AC, or the request is a question. Ask the user first.
- The ticket is a parent feature (for example #319). Implement its stories one by one.

## Rules that always apply

- Use the active `gh` account. Never run `gh auth switch`, `gh auth login` or change git user settings. If a command fails because of the account (403, 404, "must be a collaborator"), stop and tell the user.
- Ask the user before pushing, before opening the pull request, before changing repository settings and before creating cloud resources (Vercel, Neon).
- Never put real tokens or passwords in files, logs, commits, chat or `curl` commands. Never read `.env`.
- Follow `CLAUDE.md` and `.claude/rules/*`. Do not build anything outside the ticket.
- **Tests run once, in step 6 of this skill, and nowhere else.** Do not run tests while writing or fixing them, in `create-pr`, before a push, to probe a problem, or to double check. Step 6 is the only run.
- **Failure limit.** If the same check, test or command still fails after 2 retries (3 failed runs in total), stop. Do not go on with a loop of probe, fix and rerun. A diagnostic run and a fix attempt each count as one run. Tell the user what failed, the last error, what each run tried, the likely cause and the options (drop or skip the test with a note, change the plan, or ask for help). Then wait. A problem in the environment (database down, wrong `gh` account, server killed) is not retried: stop at the first failure and tell the user.

## Phase 1: Read the ticket

1. Sync `main` first, before anything else:
   - Otherwise run `git switch main` then `git pull --ff-only`. If the pull cannot fast-forward, or `main` has no remote yet, stop and tell the user.
2. Parse the issue number from `$ARGUMENTS`.
3. Run `gh issue view <number> --repo vohungbk/web-cms`.
4. Extract: story, every AC (ID and text), assumptions, dependency, test scenarios. Check the dependency story is done (merged, or present on the base branch). If it is not, tell the user and ask which base branch to use.
5. Check the branch with `git branch --show-current`.
   - If it already matches `<type>/<issue>-<slug>` for this issue, continue on it.
   - If it is `main` (synced in step 1), create the branch from it in the current checkout: `git switch -c <type>/<issue>-<slug>`.
     - `<type>`: `feat` for a Story or Feature, `fix` for a Bug, `chore` for a Task. Use only the allowed types in `.claude/rules/git-workflow.md`.
     - `<slug>`: short kebab-case from the ticket title, without the ticket code prefix. Example: `PLT-F01-S02: Scaffold Next.js And Payload` becomes `feat/313-scaffold-nextjs-and-payload`.
   - If it is another unrelated branch, stop and ask the user which branch to use.
6. Check each AC is testable. If an AC is vague or missing, ask the user. Do not guess.

## Phase 2: Explore and plan

1. Explore the repo for the code each AC touches. Follow `CLAUDE.md`, `.claude/rules/typescript-standards.md` and `.claude/rules/web-security.md`. Read the Next.js guide in `node_modules/next/dist/docs/` before using a Next.js API (see `AGENTS.md`).
2. **UI tickets: read the design first.** If the ticket has a `**Design:**` line (or the change touches `src/app/(frontend)`, `globals.css` or a component), open every linked Figma frame before writing the plan. Do not design from the code. Cover Mobile, Tablet and Desktop.
   - Read the real numbers per breakpoint: width and height, padding, gap, radius, font family, size, weight and line height, colors (token names), icon sizes. Read the layer properties, do not estimate from a screenshot.
   - If a state has no frame (for example the open menu), do not invent it. List it as an open question with a recommended answer.
   - If you cannot read the design (no access, tool limit), stop and tell the user. Do not go on from guesses.
3. Output a plan with:
   - Design (UI tickets): a table of the numbers you read, per breakpoint, with the Figma node id of each frame. The user approves these numbers with the plan.
   - Data and schema impact: Payload collections or globals, a new migration (`pnpm migrate:create`), regenerated `src/payload-types.ts`, new environment variables (`.env.example` and `src/lib/env.ts`)
   - Impact surface (what else may break, such as the home page, the `/admin` sign-in, CI, deployment)
   - Dependencies to add, each at its latest stable version, and any package that may have to be held back
   - Security notes (per `.claude/rules/web-security.md`: access control on collections and endpoints, Zod validation at the boundary, secrets only through `getEnv()`, nothing sensitive in logs)
   - Open questions, each with a recommended answer
4. Do not edit any file in this phase.

## Phase 3: HARD GATE

Stop after the plan. Ask: "Approve this plan?"

- Running this skill only plans. Never start Phase 4 in the same turn.
- No code before the user types `approve` in chat. Any reply that approves counts, for example "approve" or "approve, implement theo đề xuất".
- Treat "implement theo đề xuất" as: answer every open question with the recommended option.
- If the reply approves and adds small notes, apply the notes and implement.
- If the reply only asks for a change or asks a question, update the plan, show it again and ask again. Do not implement yet.

## Phase 4: Implement (only after the user types approve)

2. Work task by task, following the approved plan. If the plan must change, stop and ask.
3. Write tests. Test names are meaningful, for example `should return error when email is invalid`.
   - Vitest for logic and components, Playwright for user flows. Use `write-tests-from-scenarios` to turn the ticket's scenarios into tests.
   - Every collection or endpoint with access rules needs a test that an unauthorized request is denied.
   - Use fake values only. Never real secrets or personal data.
4. Follow the architecture rules:
   - Read configuration only through `getEnv()` in `src/lib/env.ts`. Add every new variable to `.env.example` (name and purpose only) and to the Zod schema together.
   - Validate input at the boundary with Zod. Set explicit `access` on every collection and global.
   - Types come from `pnpm generate:types`. No hand-written duplicates. A schema change needs a new migration. Do not edit existing migrations.
   - Business logic stays out of React components. Server Components by default.
   - Use design tokens from `globals.css`, not raw hex values.
   - UI: build exactly the numbers in the approved design table. Do not add text, labels, icons or elements the design does not have, and do not pick your own sizes, radius or weights. If the design has no frame for a state, ask before building it.
   - Do not add dependencies the plan did not list. When one is approved, install it with `pnpm add <pkg>@latest`. If it is not compatible, use the newest version that works and record it for the pull request table.
5. Run `/simplify` and apply the fixes. Run only 2 review agents: **Reuse** and **Simplification**. Do not run the Efficiency and Altitude agents. If the code is already shared or minimal, say so and move on.
6. Verify at the end, after step 5, because it changes the code. Follow `.claude/rules/definition-of-done.md` and show the exit codes. A check that fails is covered by the failure limit above:
   - Check `.env` exists with `test -f .env`. Never read it. If it is missing, ask the user to run `cp .env.example .env` and fill it in.
   - `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`.
   - Tests: run only the spec files you added or edited in this change, named one by one, not the whole suite and not the specs that merely import a changed file. Tests run here and only here. `create-pr` and the push hook do not run them again, and CI runs the full suite.
     - Vitest: `pnpm test <file> <file>`. Never `--changed main`: it follows imports and can pull in almost every spec.
     - Playwright, when you added or edited an E2E spec: `pnpm test:e2e <file> <file>`. Never `--only-changed=main`, and do not add existing specs for the impact surface. It needs a migrated database. If the database is not reachable, say so and report it as Not run. Use `PORT=3100` if port 3000 is busy.
     - Show the exit code and how many files and tests ran, and say that only the added or edited spec files ran.
   - When dependencies changed: `pnpm audit --audit-level critical`, and `pnpm outdated` for the package table.
   - A migration is applied only to the local database from the user's `.env`. If you are not sure which database `DATABASE_URL` points to, ask first.
7. Right after step 6 is green, start the dev server for the user to review. Do not ask first.
   - Check the port first: `lsof -i :3000`. If another process owns it, do not stop that process. Start on another port: `pnpm dev --port 3100`.
   - Run it in the background from the repo root. Remember the port you used.
   - UI changes: before you tell the user it matches the design, measure the running page in the built-in browser at the Figma widths (375, 768, 1280) with `getBoundingClientRect` and `getComputedStyle`. Compare each number with the design table. Say "matches" only when the numbers match. When one differs, fix it, or list it as a difference. Never report a number you measured as matching when it does not.
   - Check the app answers: `curl -s -o /dev/null -w "%{http_code}" http://localhost:<port>/` and `http://localhost:<port>/admin`. The server stops at startup if the database or an environment variable is invalid. If so, report the message.
   - Do not invent a login and do not create admin users. If the feature needs a signed-in admin, tell the user to create the first user at `/admin`. Test API changes with `curl` and tell the user how you called them. Do not hardcode credentials or commit temporary helpers.
   - Give the user the URLs, the pages and endpoints to check, and anything known to be missing (for example a page that 404s because another feature owns it).
   - Tell the user how to stop it: stop the process you started, found with `lsof -ti :<port>` (check it is this repo's `next dev`), then `kill <pid>`. Do not use `pkill` by name, because other projects may run the same command. Keep it running until the user is done. Stop it before `pnpm build`.
8. Do not commit or push unless the user asks. Wait for the user's review first, unless they already asked to commit and open the PR.
   - Commit format follows `.claude/rules/git-workflow.md`: short, imperative subject, `Refs #<n>` in the body, no emojis. Put tests in a separate commit from the feature code.
   - To push and open the pull request, use the `create-pr` skill when the user asks. It re-verifies, scans for secrets, captures screenshot evidence, fills `.github/PULL_REQUEST_TEMPLATE.md` (`Closes #<n>`, the AC table with real status, impact assessment, evidence, package table) and moves the board to `In review`. Ask the user before pushing.
   - Do not merge the pull request. The user reviews and merges. After the user merges, set the board to `Done` if the board did not do it by itself.

## Output

- List which checks from Phase 4 step 6 ran and their exit codes. Say plainly what failed or was skipped.
- UI tickets: list the design numbers you measured against the design table, and any that differ.
