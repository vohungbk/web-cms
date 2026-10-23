# Web CMS

A reusable, CMS-powered business website. Content owners manage pages, blog posts, services and media in a Payload admin, without code changes.

This repository holds the application code. Product and feature docs live in [vohungbk/web-cms-docs](https://github.com/vohungbk/web-cms-docs).

## Status

- Foundation phase (PLT-F01). The app skeleton, database, CI and tooling are added step by step.
- The "Getting started" section below is completed when the app skeleton lands (issue #313).

## Stack

- Next.js (App Router) and TypeScript
- Payload CMS 3, running inside the same Next.js app
- PostgreSQL (Neon)
- Tailwind CSS, Zod, Vitest, Playwright, ESLint, Prettier
- Vercel (hosting) and Vercel Blob (media)
- pnpm

## Getting started

Prerequisites:

- Node.js: the version in `.nvmrc`
- pnpm: the version in `packageManager` in `package.json`
- A PostgreSQL database (a Neon branch is recommended)

Steps (available after issue #313 and #315):

1. Clone the repository.
2. Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.
3. Run `pnpm install`.
4. Run `pnpm dev`.
5. Open `http://localhost:3000` for the site and `http://localhost:3000/admin` for the admin.

## Workflow

- Work on a short-lived branch. Open a pull request into `main`.
- One pull request per ticket. Link the ticket with `Closes #<number>`.
- See [CONTRIBUTING.md](CONTRIBUTING.md) for branch, commit and pull request rules.

## Keeping dependencies fresh

- Dependabot opens weekly pull requests. Minor and patch updates are grouped. Major updates get their own pull request.
- To check by hand: `pnpm outdated`.
- Any package held back from its latest version is listed here with the reason.

| Package | Installed | Latest | Reason |
|---------|-----------|--------|--------|
| (none yet) | | | |
