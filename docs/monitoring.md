# Logs, alerts and database outage

## Read the logs

- Vercel: open the project, then Logs in the sidebar. Use the Level filter and choose Error (Warning and Fatal exist too). A response with status 5xx shows as Error.
- Command line: `vercel logs --environment production --query 'level:error' --since 1h`.
- Logs are kept for a limited time, by plan: 1 hour on Hobby, 1 day on Pro, 3 days on Enterprise, and 30 days with Observability Plus. Copy what you need before it expires.

## What a log line tells you

Every error that no code handled writes one line:

```
[server-error] error=TypeError code=ECONNREFUSED digest=1169678577 method=GET path=/blog route=/blog type=render
```

- `error` is the kind of error, `code` is the error code if there is one.
- `method`, `path` and `route` tell you what the visitor asked for. The query string is never logged.
- `digest` is the id of this error. Search the log for it. The lines next to it, written by Next.js and Payload, hold the stack that shows where the error started.
- A database that cannot be reached is logged as `Cannot connect to the database at <host>:<port>/<name> (<code>)`.

## What is kept out of the logs

- No user, password or connection string. A database error shows the host and the port only.
- No request values. The failed query of the database library carries the SQL and the values of its parameters in its message, for example an email or a contact message. The server removes the values before it prints (`params: [removed]`), in the Payload log and in `console.error`. The SQL text stays, so you can still see which query failed.
- No `Key (column)=(value)` text from the database.

Do not add a log line that prints a request body, a form value or an error object as it is.

## When the database is down

What a visitor sees:

- Pages that were built in advance keep working. Pages that read the database show the friendly error page ("Something didn’t go as planned."), with no technical detail.
- The admin cannot load content.

What happens in the app:

- In staging and production the server still starts when the database is down. It logs the problem and serves the error page. Local development stops at startup instead.
- After a failed start, Payload tries to connect again on the next request (its code clears the failed attempt). This has not been tested end to end. If pages still fail after the database is back, redeploy the project to restart the site.

What to do:

1. Open Logs, filter Error, and read the `Cannot connect to the database` line.
2. Check the Neon console and the status page of Neon. A paused or suspended project, a wrong `DATABASE_URL` or a database that is down gives the same symptom.
3. When the database is back, open a page that reads it, for example the blog, and run the smoke test (`docs/deployment.md`).
4. If data was lost, follow `docs/backup-recovery.md`.

## Get an email when something fails

Vercel offers two kinds of email. Check which one your plan has.

| What you want                                                              | How                                                                                                                  | Plan                                        |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| An email when the site returns many errors (for example a database outage) | Alerts, with an Error anomaly monitor. It compares the error count of a route in five minutes with its normal level. | Pro with Observability Plus, and Enterprise |
| An email when a deployment fails                                           | Notifications, Deployment Failures. It goes to the person who created the deployment, by web and email.              | All plans                                   |

Set up an error alert (needs a team Owner):

1. In Vercel open the team, then Settings, then Alerts.
2. Click Add Monitor.
3. Under Triggers choose Error anomaly, then Next.
4. Enter a name and choose the production project, then Create Monitor.
5. Choose the Notification Severity. Under destinations choose Vercel Notifications, which sends email and web notifications. Turn on Subscribe Team Owners to include the owners. Click Done.

Notes:

- After you turn on Observability Plus, error alerts start working after about 24 hours.
- Each person sets their own deployment failure emails: open the team, then Settings, Account, My Notifications, Deployment Failures.
- On a plan without alerts, nobody is emailed about a database outage. Look at Logs after each release and run the smoke test. Tell the product owner so they can decide on a plan.
