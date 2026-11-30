# Backup and recovery

What is stored where, who looks after it, and how to get data back.

## What holds data

| Data                                                      | Where                   | Backup                                                      |
| --------------------------------------------------------- | ----------------------- | ----------------------------------------------------------- |
| Pages, posts, services, settings, users, contact messages | Neon PostgreSQL         | Neon history (instant restore) and daily backups, see below |
| Uploaded media files                                      | Vercel Blob             | None built in. Keep your own copy if the files matter       |
| Code and documents                                        | GitHub                  | Git history                                                 |
| Environment variables and secrets                         | Vercel project settings | None. Keep them in the team password manager                |

## Who is responsible

| Task                                                     | Owner                                           |
| -------------------------------------------------------- | ----------------------------------------------- |
| Keep the daily backup running and the history window set | Owner of the Neon account                       |
| Check that the backup exists, once a month               | Owner of the Neon account                       |
| Decide to restore, and choose the time to go back to     | Owner of the site                               |
| Run the restore and the checks after it                  | A developer, with the owner of the Neon account |
| Keep the copy of media files and secrets                 | Owner of the site                               |

Fill in this table when the production database is set up, and keep it current:

| Item                                | Value |
| ----------------------------------- | ----- |
| Neon plan                           |       |
| History window (Settings, Postgres) |       |
| Daily backup set up on              |       |
| Last restore test                   |       |

## Backup

Neon keeps a continuous history of changes. Instant restore uses it to go back to any moment inside the history window. The window depends on the plan: up to 6 hours on Free, up to 7 days on Launch and up to 30 days on Scale. Neon's default is 6 hours on Free and 1 day on paid plans. Check the current numbers on Neon's plans page.

The history window is not a daily backup. For a daily backup:

1. Open the production project in the Neon console and set a backup schedule (Neon calls these snapshots and backup schedules). They are available on the root branch of the project, which is where the production database should live. Read Neon's "Backup strategies" page for the options on your plan.
2. Or run a nightly `pg_dump` export of the production database and store it outside Neon. Neon's documentation has a guide for this.
3. Set the History window to the longest that your plan allows: Settings, Postgres, History window, then Save.

Check once a month that a recent daily backup exists.

Media files are in Vercel Blob. Its documentation describes storage durability but no backup, versioning or undelete, so a deleted file cannot be assumed recoverable. The media library never lets two uploads with the same name overwrite each other. If the files matter, keep your own copy of the store.

## Recovery

Use instant restore when content was deleted or changed by mistake, or when a bad release damaged data.

1. Decide the time to go back to. Note what will be lost: everything saved after that time.
2. In the Neon console, select the branch of the affected environment. Open Postgres database, Backup & Restore, then Restore from history.
3. On the Restore page keep the From history tab. Choose a timestamp. Use Time Travel Assist first to run a read-only query at that time and confirm it is the right moment.
4. Click Next, read the confirmation and click Restore.
5. Neon overwrites the branch in place. The branch keeps its name and connection string, so the app needs no new settings. Connections are briefly interrupted.
6. Neon first creates a backup branch named `<branch>_old_<time>`. It appears on the Branches page and holds the data from just before the restore. Delete it when you no longer need it.
7. Run the smoke test (see `docs/deployment.md`). Sign in to the admin and open a page you know.

After a restore, check that the version of the app matches the database. A restore to a time before a migration puts the schema back as it was. If the running app expects the newer schema, roll the app back too (see Roll back in `docs/deployment.md`).

To recover from a daily backup that is outside Neon, restore the dump into a new empty database, check it, and then point `DATABASE_URL` of the environment at it in Vercel and redeploy. Do not restore over a database that still holds data you need.

## Test the restore before launch

Do this once on staging, never on production with live data:

1. In the staging admin, create a page with a title that starts with `restore-test`.
2. Note the time. Wait a few minutes. Delete the page.
3. Run the steps under Recovery on the staging branch, with a time just after you created the page.
4. Check that the page is back, then delete it again.
5. Write the date in the table above under Last restore test.

Note: if the history window of the plan is short (6 hours), do the whole test inside it.
