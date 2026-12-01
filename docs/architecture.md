# Architecture

Web CMS is one Next.js application. Payload CMS is integrated into it: the public website, the admin UI and the Payload API are deployed together on Vercel. PostgreSQL, Vercel Blob and Resend are external services.

## Diagram

```mermaid
flowchart LR
    Visitor["Visitor<br/>(browser)"]
    Editor["Editor / Administrator<br/>(browser)"]

    subgraph Vercel["Vercel: one Next.js application"]
        direction TB
        Public["Public website<br/>src/app/(frontend)<br/>React Server Components"]
        Admin["Payload admin UI<br/>/admin"]
        API["Payload REST API<br/>/api (incl. /api/media/file)"]
        Contact["Contact form<br/>server action"]
        Payload["Payload CMS<br/>collections, access rules,<br/>drafts, hooks, Local API"]
        Public -->|Local API| Payload
        Contact -->|Local API| Payload
        Admin --> API
        API --> Payload
    end

    DB[("PostgreSQL<br/>(Neon)")]
    Blob[("Vercel Blob<br/>uploaded media")]
    Resend["Resend<br/>email API"]

    Visitor -->|HTTPS| Public
    Visitor -->|submits form| Contact
    Visitor -->|image requests| API
    Editor -->|HTTPS, signed in| Admin
    Payload -->|"Drizzle (pg)"| DB
    Payload -->|"upload / read<br/>(when token is set)"| Blob
    Contact -->|"optional, when email<br/>delivery is on"| Resend
```

Inside the box is code in this repository that runs in the same deployment. Outside the box are external services. Without `BLOB_READ_WRITE_TOKEN` (local development only) media stays on local disk instead of Vercel Blob.

## Flows

**Request flow (public site).** A visitor opens a page. The Next.js App Router renders it on the server. The page reads published content through the Payload Local API, which queries PostgreSQL directly, without an HTTP hop. The HTML is returned to the browser. Only published content is public.

**Content management flow.** An Editor or Administrator signs in at `/admin`. Payload sets an HTTP-only session cookie. The admin UI calls the Payload API. Access rules in `src/access` check the role on every request. Pages, posts, projects and services support drafts: a record becomes public when it is published.

**Database persistence.** Payload stores all content in PostgreSQL through `@payloadcms/db-postgres`. The schema changes only through committed migrations in `src/migrations` (`pnpm migrate`). Automatic schema push is off. The build on Vercel runs `pnpm migrate` before `pnpm build`.

**Media upload and retrieval.** An editor uploads an image in the Media collection. With a Blob token set, the file is stored in Vercel Blob. Without one, it is written to disk. Public pages request images from `/api/media/file/<name>`, through the Next.js image optimizer. Only image files are readable without signing in. Media records need a signed-in user.

**Contact form submission.** The form posts to a server action. The server validates the input with Zod, rejects honeypot hits, applies a rate limit, then delivers the message according to `CONTACT_DELIVERY_MODE`: store it as a record in the admin, send it by email through Resend, or both (the default). Resend is called only when email delivery is configured.

## Deployment boundary

| Where it runs        | What                                                          |
| -------------------- | ------------------------------------------------------------- |
| Vercel (one project) | Public site, Payload admin, Payload API, contact form handler |
| Neon                 | PostgreSQL database                                           |
| Vercel Blob          | Uploaded media in staging and production                      |
| Resend               | Contact emails, optional                                      |

See [deployment.md](deployment.md) and [demo-deployment.md](demo-deployment.md) for the steps, and [environments.md](environments.md) for the variables.
