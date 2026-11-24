---
description: Use when declaring work finished or reviewing a PR. Covers the verification checklist that gates every merge.
see_also:
  - .claude/rules/web-security.md
  - .claude/rules/typescript-standards.md
  - .claude/rules/git-workflow.md
---

# Definition of Done

A feature or fix is not done until every item below is verified.

## 1. All builds pass

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

All must exit 0 with no errors. Warnings in changed files should be addressed.

## 2. Tests pass

```bash
pnpm test        # Vitest: unit and integration (integration needs TEST_DATABASE_URL)
pnpm test:e2e    # Playwright: needs a migrated database (pnpm migrate)
```

- The spec files added or edited in the change must pass. Run only those files, once, in `implement-story` step 6, named one by one (`pnpm test <file>`, `pnpm test:e2e <file>`). Never use `--changed main` or `--only-changed=main`, and do not run the whole suite: CI runs it.
- New functionality has tests. Name tests by behavior, for example `should return error when email is invalid`.
- Cover the happy path and at least two edge cases for each acceptance criterion.
- Tests come from the ticket's test scenarios. Use the `write-tests-from-scenarios` skill when it exists.

## 3. Browser verification

Start the app (`pnpm dev`) and check it in a browser. Use another port if 3000 is busy (`pnpm dev --port 3100`).

Verify:

- [ ] The feature works as expected (golden path)
- [ ] Edge cases are handled (empty states, error states)
- [ ] No console errors or unhandled exceptions
- [ ] Navigation flows work correctly
- [ ] Existing features still work (no regressions)
- [ ] The admin sign-in page at `/admin` still loads
- [ ] Layout holds on mobile (375), tablet (768) and desktop (1280)
- [ ] Keyboard focus is visible and labels exist on form fields

## 4. Security checklist

Per `.claude/rules/web-security.md`:

- [ ] No hardcoded secrets in source
- [ ] Secrets read through `getEnv()` and kept on the server
- [ ] No sensitive data logged
- [ ] New env variables added to `.env.example` and `src/lib/env.ts`
- [ ] New collections and endpoints have explicit access control and Zod validation
- [ ] `pnpm audit --audit-level critical` is clean

## 5. Code quality

Per `.claude/rules/typescript-standards.md`:

- [ ] No lint or type warnings in changed files
- [ ] Types come from `payload-types.ts`, with no hand-written duplicates
- [ ] Schema change has a migration and regenerated types
- [ ] Design tokens used instead of hard-coded colors and sizes
- [ ] Dependencies are the latest stable versions. Any held-back package is listed in the README with a reason

## 6. Documentation

- [ ] CLAUDE.md updated if architecture or commands change
- [ ] README or `docs/` updated for new commands, env variables or setup steps
- [ ] Pull request links the ticket (`Closes #n`) and shows the real command output

## Anti-patterns

- "Tests would pass." Run them. Paste the exit code.
- "Builds on my machine." Run all checks from the command line, the same as CI.
- "Verified in my head." Run the app and test the feature.
- Reporting a skipped or failing step as done. Say what failed or was skipped.

## Verification order

1. Typecheck, lint, format check
2. Run unit and integration tests
3. Build
4. Run the app in a browser, verify the golden path
5. Check the console and server logs for errors
6. Test edge cases
7. Verify no regressions in related features
8. Run end-to-end tests
