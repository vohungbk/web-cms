# Access and least privilege

Give each person and each service only the access it needs for production, and no more. Review it before every release.

## People

| System                      | Who needs access                                | What to give                                                                                                                                                                                                                                  |
| --------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub repository           | Developers                                      | The lowest repository role that lets them do their job. Nobody pushes to `main`.                                                                                                                                                              |
| Vercel (production project) | The owner, and the developers who release       | Owner for the account holder only. Use Member for people who deploy. Use Developer for people who need preview deployments but must not change production environment variables. Use Security or Billing roles for people with only that job. |
| Neon (production project)   | The owner, and the developer who runs a restore | Invite only these people to the organization. Remove people who leave.                                                                                                                                                                        |
| Resend                      | The owner                                       | One account holder. Developers do not need it.                                                                                                                                                                                                |
| Site admin (`/admin`)       | Content editors                                 | One account per person. No shared account. The smoke test has its own account.                                                                                                                                                                |

Rules:

- Use a personal account for every person. Do not share a login.
- Remove access on the day a person leaves the team or changes job.
- Production secrets are set in Vercel only. A person who does not deploy does not need to see them. See `docs/environments.md`.
- In Vercel, a Developer cannot change production environment variables and cannot invite members. A Member can create deployments. Roles at project level exist on the Enterprise plan only.

## Services

Each secret is used by one service, with the smallest permission that works.

| Secret                                      | Used for                                                    | Least privilege                                                                                                                                                                                                       |
| ------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                              | The app reads and writes content. The build runs migrations | One database per environment. Never share it between staging and production. See "Database role" below.                                                                                                               |
| `PAYLOAD_SECRET`                            | Signs sessions                                              | A different value per environment. Server only.                                                                                                                                                                       |
| `BLOB_READ_WRITE_TOKEN`                     | Stores uploaded media                                       | One Blob store per environment. The token is read-write and does not expire, so keep it in Vercel only. To revoke it, open the store in Vercel, then its Projects tab and choose Revoke Token.                        |
| `RESEND_API_KEY`                            | Sends contact emails                                        | Create the key with Sending access, not Full access, and limit it to the sending domain. Change a key in the Resend dashboard under More options, then Edit API key. Delete a key that has not been used for 30 days. |
| `SMOKE_ADMIN_EMAIL`, `SMOKE_ADMIN_PASSWORD` | The smoke test (see `docs/deployment.md`)                   | An admin account used only for this. Remove it when you stop using the smoke test.                                                                                                                                    |

What the application itself allows (set in code, with tests):

- Every collection and the Site Settings need a signed-in user with a role for every operation. A rule in `src/access` is required, so a new collection cannot go live without a decision. A user with no known role can do nothing.
- Two CMS roles exist. An Administrator can do everything. An Editor manages pages, posts, services, categories and media. An Editor cannot open Site Settings, contact messages or the user list, cannot create or delete users, and cannot change a role. An Editor can read and update only their own account (for example the password). The server checks this on every request, and a role change applies on the next request.
- The last Administrator cannot be deleted or demoted in the CMS. Server scripts that run without a user are not limited by this rule.
- A visitor cannot create or change content. The contact form is the one public action. It reaches the database through the server, and nobody can create a contact message through the API.
- Only the image files of the media library are readable without signing in. The records (alt text, caption, other files) need a signed-in Administrator or Editor.
- Secrets are read only on the server through `getEnv()`. No secret has a public prefix.

### Database role

The app connects with one database role. That role must be able to change the schema, because the build runs `pnpm migrate` with the same `DATABASE_URL`.

A stricter setup uses two roles: one that can change the schema, used only for migrations, and one that can read and write rows, used by the running site. This needs a second connection string and a change to the build, so it is not done yet and needs its own ticket.

Note about Neon: roles created in the console, with the API or with the CLI are members of `neon_superuser` by default. Roles created with SQL get only basic privileges and need explicit grants. Neon's documentation does not say how to stop a role from changing the schema, so check before you rely on it.

## Review before every release

Do this before step 3 of Release to production in `docs/deployment.md`. It takes a few minutes.

- [ ] Every person in the Vercel team and the Neon organization still needs access, and has the lowest role that works.
- [ ] No former team member has access to GitHub, Vercel, Neon or Resend.
- [ ] Production uses its own database, `PAYLOAD_SECRET` and Blob store, not the staging ones.
- [ ] The Resend key has Sending access only.
- [ ] No key or token is older than needed: unused keys are deleted.
- [ ] The smoke test account exists only if the smoke test is still used.
- [ ] The list of administrators in `/admin` has only current editors.

This review is an inferred rule of the ticket. The product owner confirms how often it is done.
