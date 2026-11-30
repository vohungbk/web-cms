import type { ImageKey } from './catalogue'
import { bullets, doc, h2, p, steps } from './richtext'

const contact = { link: '/contact', text: 'Tell us about your project' }

type ServiceSeed = {
  slug: string
  title: string
  summary: string
  image: ImageKey
  sortOrder: number
  description: ReturnType<typeof doc>
}

export const SERVICES: ServiceSeed[] = [
  {
    slug: 'web-development',
    title: 'Web Development',
    summary:
      'Fast, accessible business websites built on Next.js and a CMS your team can edit without a developer. From a five-page company site to a multi-language content platform.',
    image: 'serviceWeb',
    sortOrder: 1,
    description: doc(
      p(
        'A website is often the first conversation a customer has with your business. We build sites that load quickly, read clearly on every screen and are easy for your own team to keep up to date.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'A website that looks dated and is slow on mobile, so visitors leave before they read anything.',
        'Content changes that wait weeks for a developer because every edit needs code.',
        'A site that ranks poorly because pages are heavy, unstructured or missing basic metadata.',
        'A rebuild that risks losing the search traffic you already earn.',
      ),
      h2('What you get'),
      ...bullets(
        'A responsive, accessible website built to WCAG 2.1 AA with a design system you can extend.',
        'A content management setup with page blocks, so editors can build and change pages safely.',
        'Search-friendly structure: clean URLs, page titles, descriptions, sitemap and social previews.',
        'Performance work measured against Core Web Vitals, with a short report at handover.',
        'Documentation and a training session for the people who will edit the site.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Discovery: we review your goals, audience, content and existing site in a short workshop.',
        'Design: page layouts and components are reviewed with you in a clickable prototype.',
        'Build: we develop in two-week cycles and share a working preview after each one.',
        'Launch: we migrate content, set up redirects, test and release with a rollback plan.',
        'Support: a fixed period of care after launch covers fixes, questions and small changes.',
      ),
      p('Planning a new site or a rebuild? ', contact, '. We reply within two working days.'),
    ),
  },
  {
    slug: 'saas-product-development',
    title: 'SaaS Product Development',
    summary:
      'From first prototype to a billing, multi-tenant product in production. We build the software, the infrastructure and the foundations that let a SaaS team keep shipping.',
    image: 'serviceSaas',
    sortOrder: 2,
    description: doc(
      p(
        'Building a SaaS product is different from building a website. You need accounts, roles, billing, reliable data and a release process that does not slow the team down as it grows. We help founders and product teams get all of that in place without over-building.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'An idea that needs a working product in front of real users within a few months.',
        'A prototype that was built to demo and now struggles under real usage.',
        'A small team that needs senior engineering help without hiring a whole department.',
        'Unclear scope, where every feature feels equally urgent.',
      ),
      h2('What you get'),
      ...bullets(
        'A prioritised roadmap that separates what proves the idea from what can wait.',
        'A production-ready application with authentication, roles, subscription billing and an admin area.',
        'Automated tests, continuous integration and monitoring from the first release.',
        'Architecture notes that explain the decisions, so your next engineers can pick the code up quickly.',
        'A hand-over plan: we work with your team, or hand the product to them.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Scoping: we define the smallest release that tests your main assumption.',
        'Foundation: we set up the codebase, environments, deployment and core data model.',
        'Delivery: weekly demos of working software, with scope adjusted to what we learn.',
        'Launch: load checks, security review and a staged release to your first users.',
        'Growth: ongoing development in a monthly capacity plan, or a clean hand-over.',
      ),
      p(
        'Have a product idea or a prototype to harden? ',
        contact,
        ' and we will suggest a first release.',
      ),
    ),
  },
  {
    slug: 'ui-ux-design',
    title: 'UI/UX Design',
    summary:
      'Research-led interface design for websites and software products. We turn unclear workflows into clear screens and deliver a design system developers can build from.',
    image: 'serviceUx',
    sortOrder: 3,
    description: doc(
      p(
        'Good design is not decoration. It removes steps, answers questions before they are asked and makes the next action obvious. We design interfaces from real user tasks and test them before anyone writes production code.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'New users sign up but never reach the moment where the product is useful.',
        'A product that grew feature by feature and now feels inconsistent.',
        'Developers and designers who disagree because the design has no shared rules.',
        'Support questions that point to confusing labels, flows or error messages.',
      ),
      h2('What you get'),
      ...bullets(
        'User research summary: interviews, task analysis and the main problems found.',
        'User flows and wireframes for the key journeys.',
        'High-fidelity screens for mobile, tablet and desktop in Figma.',
        'A design system with colours, type, spacing, components and usage notes.',
        'A usability test of the prototype with five to eight participants, and a list of changes.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Understand: stakeholder interviews and a review of analytics, support tickets and competitors.',
        'Explore: we sketch flows and test the riskiest ideas with a rough prototype.',
        'Design: we build the full interface and the shared components.',
        'Validate: we test with real users and refine the screens.',
        'Hand off: annotated files and a working session with your developers.',
      ),
      p('Want a second pair of eyes on a product or a new design? ', contact, '.'),
    ),
  },
  {
    slug: 'cms-and-headless-cms-solutions',
    title: 'CMS & Headless CMS Solutions',
    summary:
      'Content platforms that marketing teams enjoy using and developers enjoy maintaining. We select, build and migrate to Payload, headless and traditional CMS setups.',
    image: 'serviceCms',
    sortOrder: 4,
    description: doc(
      p(
        'The right CMS lets editors publish with confidence and keeps developers out of routine content work. We design the content model around how your team actually works, then build the editing experience and the website that reads from it.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'Editors are afraid to change pages because the layout breaks.',
        'The same content is copied into a website, an app and a newsletter by hand.',
        'An old CMS that is slow, insecure or no longer supported.',
        'A headless project that started with a tool choice instead of a content model.',
      ),
      h2('What you get'),
      ...bullets(
        'A content model that matches your business: pages, posts, products, people, locations.',
        'A tailored admin with clear labels, validation, draft and publish states and role-based access.',
        'Reusable page blocks, so editors compose pages without breaking the design.',
        'Media handling with required alt text, image optimisation and file limits.',
        'A migration plan and scripts for existing content, with redirects for changed URLs.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Audit: we map your content, workflows and the people who publish.',
        'Model: we agree the content types and relationships before building anything.',
        'Build: we set up the CMS, the editing experience and the connected website.',
        'Migrate: we move content in batches and check it page by page.',
        'Train: editors get a recorded walkthrough and a written guide.',
      ),
      p(
        'Not sure whether you need a headless CMS at all? ',
        contact,
        ' and we will give you an honest answer.',
      ),
    ),
  },
  {
    slug: 'api-and-backend-engineering',
    title: 'API & Backend Engineering',
    summary:
      'Reliable APIs, data models and integrations for web and mobile products. We design for clear contracts, safe changes and the load you expect next year.',
    image: 'serviceApi',
    sortOrder: 5,
    description: doc(
      p(
        'Behind every good product is a backend that stays quiet. We build APIs and data layers that are well documented, tested and observable, so that changes ship without surprises.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'Slow endpoints and database queries that get worse as data grows.',
        'Integrations with payment, shipping, CRM or ERP systems that fail without telling anyone.',
        'An API with no documentation, so each client team reverse-engineers it.',
        'A monolith that is hard to change, or a set of services that is too complex for the team.',
      ),
      h2('What you get'),
      ...bullets(
        'An API with a written contract (OpenAPI), versioning and consistent error responses.',
        'A data model and migrations designed for the queries you actually run.',
        'Authentication, authorisation and input validation on every endpoint.',
        'Background jobs, queues and retries for work that should not block a request.',
        'Logging, metrics and alerts, so you see problems before your users do.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Review: we read the existing code, data and incidents, or the requirements for a new system.',
        'Design: we agree the contract, the data model and the failure cases.',
        'Build: we develop with automated tests and a staging environment from day one.',
        'Harden: load tests, security checks and a runbook for the team that operates it.',
        'Operate: optional monitoring and on-call support for the first months.',
      ),
      p('Need a dependable backend or a fix for a slow one? ', contact, '.'),
    ),
  },
  {
    slug: 'technical-consulting',
    title: 'Technical Consulting',
    summary:
      'Independent advice on architecture, technology choices and delivery. A short engagement that gives your team a clear plan, a risk list and an honest second opinion.',
    image: 'serviceConsulting',
    sortOrder: 6,
    description: doc(
      p(
        'Sometimes you do not need a project team. You need a senior engineer to look at the situation, say what they see and help you decide. Our consulting engagements are short, focused and written down.',
      ),
      h2('Problems we solve'),
      ...bullets(
        'A major technology decision with no one internally who has made it before.',
        'A vendor proposal that you cannot judge on your own.',
        'A product that is slow, fragile or expensive to run, with no clear cause.',
        'A growing team that needs engineering standards, code review habits and a release process.',
      ),
      h2('What you get'),
      ...bullets(
        'A written assessment with findings ranked by risk and effort.',
        'Options with trade-offs, and a clear recommendation with the reasons.',
        'A practical plan for the next three to six months.',
        'A review session with your team so the advice is understood, not just delivered.',
      ),
      h2('How an engagement works'),
      ...steps(
        'Kick-off: we agree the question, the people to talk to and the material to review.',
        'Assessment: one to three weeks of interviews, code and infrastructure review.',
        'Report: findings, options and a recommendation, in plain language.',
        'Follow-up: a review call a month later to check progress and adjust the plan.',
      ),
      p('Facing a decision you want a second opinion on? ', contact, '.'),
    ),
  },
]
