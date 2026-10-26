---
name: write-tests-from-scenarios
description: Turn the test scenarios table of a GitHub ticket into automated Vitest and Playwright tests. Use when the user gives a ticket number or URL from vohungbk/web-cms and asks to write, add or generate tests from its test scenarios, or when implement-story reaches the testing step. Maps each scenario to a test level, adds edge cases, runs the tests, and reports a coverage matrix.
argument-hint: <issue-number>
---

# Write Tests From Scenarios

Convert a ticket's TEST SCENARIOS table into tests that live in the repo and run in CI.

## When to use

- The user asks for tests for a ticket, or says "write tests from the scenarios of #n".
- `implement-story` is at its implement or verify step and needs tests.

## When not to use

- The user wants the feature built too: use `implement-story`, which calls this skill.
- The ticket has no test scenarios. Ask the user, or derive tests from the AC only after they agree.

## Rules that always apply

- Use the active `gh` account. Never run `gh auth switch`, `gh auth login` or change git user settings.
- Never put real tokens or passwords in tests. Use obvious fake values.
- Do not weaken, skip or delete a test to make a check pass. If a scenario fails, report the failure.
- No emojis in test names or comments.
- **Failure limit.** If the same check, test or command still fails after 2 retries (3 failed runs in total), stop. Do not go on with a loop of probe, fix and rerun. A diagnostic run and a fix attempt each count as one run. Tell the user what failed, the last error, what each run tried, the likely cause and the options (drop or skip the test with a note, change the plan, or ask for help). Then wait. A problem in the environment (database down, wrong `gh` account, server killed) is not retried: stop at the first failure and tell the user.

## Steps

### 1. Read the scenarios

```bash
gh issue view <n> --repo vohungbk/web-cms --json number,title,body
```

Parse the TEST SCENARIOS table. Columns: No., AC ID, Test case ID, Priority, Test objective, Test level, Testing type, Test design technique, Test data, Notes. Also read the AC table so each scenario is tied to its criterion.

### 2. Map each scenario to a test level

| Test level in the ticket                                           | Tool and location                                                                           |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Unit                                                               | Vitest, `tests/unit/<topic>.spec.ts`                                                        |
| Integration, API / Integration                                     | Vitest, `tests/integration/<topic>.spec.ts` (needs `TEST_DATABASE_URL` when it uses the DB) |
| System (E2E)                                                       | Playwright, `tests/e2e/<topic>.e2e.spec.ts`                                                 |
| Documentation review                                               | Vitest file-content test in `tests/unit/` (check the doc or command exists)                 |
| Cannot be automated here (GitHub or Vercel settings, human review) | Do not fake it. List it as a manual check in the report                                     |

Examples from this repo: `tests/unit/env.spec.ts`, `tests/unit/database.spec.ts`, `tests/unit/ci-config.spec.ts`, `tests/e2e/skeleton.e2e.spec.ts`.

### 3. Write the tests

- One `describe` per story or topic. One `it` per scenario, plus edge cases.
- Name by behavior: `should return error when email is invalid`. Put the test case ID in a comment above the test, for example `// PLT-F01-S03-TC04`.
- Turn "Given / When / Then" objectives into arrange, act, assert.
- Use the technique column as a hint: error guessing means negative and boundary inputs; equivalence partitioning means one case per class; state transition means test the order of steps.
- For every behavior add the happy path and at least two edge cases (empty, too long, wrong type, missing, boundary).
- Security-type scenarios: assert that secrets, passwords and connection strings do not appear in messages or logs.
- Playwright: use role and label selectors. No fixed sleeps; use web-first assertions. If port 3000 is busy, run with `PORT=3100`.
- Follow `.claude/rules/typescript-standards.md`. Do not duplicate production logic in the test.

### 4. Run them

```bash
pnpm test --changed main
pnpm test:e2e --only-changed=main      # when E2E tests were added; needs a migrated database
pnpm typecheck && pnpm lint && pnpm format:check
```

Show the real results. If a new test fails because the feature is not built yet, say that clearly (this is expected in a test-first flow) and do not mark it as passing.

### 5. Report a coverage matrix

| AC ID | Test case ID | Level | Test file | Result |
| ----- | ------------ | ----- | --------- | ------ |

Use `Pass`, `Fail`, `Manual` (cannot be automated, with the reason) or `Not run`. Then list added edge cases and any scenario left uncovered.

### 6. Board status

If the ticket is still `Ready` and you are working on it alone, move it to `In progress`:

```bash
.claude/skills/implement-story/scripts/set-board-status.sh <n> "In progress"
```

Do not move it to `In review` or `Done`; `implement-story` and the user do that.

### 7. Commit

Commit tests on the ticket's branch with a short message such as `Add tests for PLT-F01-S03 scenarios` and `Refs #<n>`. Ask the user before pushing.
