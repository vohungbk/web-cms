# GitHub repository settings

Recommended values for the repository page. Editing files in the repository does not change any of these settings. The owner applies them by hand in GitHub (Settings, or the gear icon next to "About"). Nothing here has been applied.

## About

| Field       | Value                                                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Description | A full-stack, CMS-powered business website built with Next.js, Payload CMS, PostgreSQL, and TypeScript.                                |
| Website     | Pending. No live demo is published or verified yet. Add the URL only after the deployment is checked.                                  |
| Topics      | `nextjs`, `nextjs-app-router`, `payload-cms`, `headless-cms`, `cms`, `typescript`, `postgresql`, `tailwindcss`, `vercel`, `full-stack` |

All topics match the code: Next.js App Router, Payload CMS 3, PostgreSQL through the Postgres adapter, Tailwind CSS 4, TypeScript and Vercel hosting. No topic was added for a feature that does not exist.

## Social preview

- Asset: [`assets/social-preview.png`](assets/social-preview.png), 1280 x 640 pixels. The editable source is [`assets/social-preview.svg`](assets/social-preview.svg).
- Upload it in Settings, General, Social preview, Edit, Upload an image. This needs admin access to the repository, so it is a manual step.
- To export the PNG again after editing the SVG, from the repository root:

```bash
node -e "require('sharp')('docs/assets/social-preview.svg',{density:72}).png({compressionLevel:9}).toFile('docs/assets/social-preview.png')"
```

## License

The repository has an MIT license: the root [`LICENSE`](../LICENSE) file, copyright 2026 Hung Vo. GitHub shows it in the About box after the file is on the default branch.

## Other settings

| Setting        | Recommendation                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default branch | `main`. It is protected: changes go through pull requests that link a ticket.                                                                                                                 |
| Issues         | Keep on. Tickets and acceptance criteria are tracked as GitHub issues.                                                                                                                        |
| Discussions    | Optional. Turn on only if you want public questions from visitors. Not needed for the portfolio.                                                                                              |
| GitHub Pages   | Not applicable. The site runs on Vercel with a server, so Pages is not used.                                                                                                                  |
| Actions        | Keep the CI workflow as it is. At the time of writing the free Actions quota is used up (see [demo-deployment.md](demo-deployment.md)), so do not show a CI badge until the checks run again. |
