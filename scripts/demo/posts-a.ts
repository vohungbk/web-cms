import { doc, h2, h3, ol, p, ul } from './richtext'
import type { PostSeed } from './posts-types'

const contact = { link: '/contact', text: 'talk to us' }

export const POSTS_A: PostSeed[] = [
  {
    slug: 'how-to-choose-the-right-technology-stack-for-your-saas-product',
    title: 'How to Choose the Right Technology Stack for Your SaaS Product',
    excerpt:
      'A practical way to pick languages, frameworks and infrastructure for a new SaaS product, based on your team, your timeline and the problems you must solve first.',
    author: 'Daniel Reyes',
    categories: ['Engineering', 'Strategy'],
    cover: 'postTechStack',
    publishedAt: '2026-03-12T08:30:00.000Z',
    seo: {
      title: 'How to Choose the Right Tech Stack for Your SaaS Product',
      description:
        'A practical guide to choosing a SaaS technology stack: start from your team and your product, compare options fairly and avoid costly rewrites later.',
    },
    content: doc(
      p(
        'Few early decisions feel as weighty as the technology stack. Founders worry that the wrong choice will slow them down, scare off developers or force an expensive rewrite. The good news is that for most SaaS products there is no single correct answer. There are, however, a handful of questions that reliably lead to a sensible one.',
      ),
      h2('Start with the product, not the tools'),
      p(
        'Before comparing frameworks, write down what the product must do in its first year. Does it handle real-time updates? Large file uploads? Heavy reporting? Strict data residency? These requirements narrow the options far more than personal preference does. A product that is mostly forms, tables and workflows has very different needs from one that processes video or streams sensor data.',
      ),
      p(
        'Also write down what the product does not need yet. Many teams adopt a microservice architecture, a message queue and a container platform for a product that has twenty users. Every one of those adds cost and moving parts. Choose the simplest architecture that can carry the next twelve months, and make sure it can grow after that.',
      ),
      h2('Weigh the team you have'),
      p(
        'The most productive stack is usually the one your team already knows well. A team that is fluent in TypeScript will ship a TypeScript product faster and with fewer defects than the same team learning a new language under deadline. If you plan to hire, consider the local talent market too. A popular, well-documented technology makes hiring and onboarding easier.',
      ),
      p(
        'This is where an honest assessment helps. Ask who will maintain the product in two years. If the answer is a small team, favour boring, well-supported technology with strong tooling over the latest framework.',
      ),
      h2('Evaluate each layer with the same checklist'),
      p('A typical SaaS stack has four layers. For each one, ask the same questions:'),
      ul(
        'Is it actively maintained, and when was the last stable release?',
        'Is there good documentation and a community that answers questions?',
        'Can we hire people who know it, or train people quickly?',
        'How does it behave at ten times our current load?',
        'How hard would it be to replace later?',
      ),
      h3('Frontend and application layer'),
      p(
        'For most business products, a React-based framework such as Next.js gives you server rendering, routing and a large ecosystem. It also lets one team work across the interface and the server code. Alternatives such as Vue or SvelteKit are equally capable. Pick the one your team prefers.',
      ),
      h3('Backend and data'),
      p(
        'A relational database such as PostgreSQL is a safe default for SaaS. It handles transactions, reporting and flexible queries, and it scales further than most products ever need. Reach for a document store, a search engine or a cache when you have a clear reason, not before.',
      ),
      h3('Infrastructure and delivery'),
      p(
        'Managed platforms remove a lot of operational work. Hosting on a platform that builds, deploys and scales your application means your engineers spend their time on the product. Add automated tests and a deployment pipeline early. They cost little at the start and become expensive to add later.',
      ),
      h2('Plan for change instead of predicting it'),
      p(
        'No one can predict exactly how a product will evolve. What you can do is keep the parts loosely connected. Put business rules in one place, keep the API between your frontend and backend explicit, and avoid scattering vendor-specific code through the application. When a component needs to change, a clean boundary turns a rewrite into a replacement.',
      ),
      h2('A short decision process'),
      ol(
        'List the must-have requirements for the first year.',
        'Shortlist two or three stacks your team could deliver with.',
        'Build a small spike: one real feature, end to end, in each.',
        'Compare delivery speed, code clarity and how the team felt working with it.',
        'Decide, write down why, and revisit the decision only when the facts change.',
      ),
      h2('Conclusion'),
      p(
        'A good stack is one your team can deliver with, your users can rely on and your future engineers can understand. Start from the product, respect the team you have, choose proven tools and keep the boundaries clean. If you would like an outside view on a decision you are facing, ',
        contact,
        ' and we will walk through it with you.',
      ),
    ),
  },
  {
    slug: 'headless-cms-vs-traditional-cms-what-businesses-should-know',
    title: 'Headless CMS vs Traditional CMS: What Businesses Should Know',
    excerpt:
      'Both approaches work. This guide explains how each one differs, what it costs in practice and which type of business benefits from which.',
    author: 'Priya Nair',
    categories: ['CMS & Content'],
    cover: 'postHeadless',
    publishedAt: '2026-04-09T09:00:00.000Z',
    seo: {
      title: 'Headless CMS vs Traditional CMS: What Businesses Should Know',
      description:
        'Headless or traditional CMS? Learn how they differ, the trade-offs for cost, speed and editing, and which suits your website or product.',
    },
    content: doc(
      p(
        '“Headless” has become one of the most repeated words in web projects, and it often arrives without a clear explanation. Business owners are told they need it, or that they do not. The truth is more useful: each approach fits certain situations well and others poorly.',
      ),
      h2('The difference in one paragraph'),
      p(
        'A traditional CMS manages content and also produces the website that shows it. Content, templates and plugins live together in one system. A headless CMS manages content only. It makes the content available through an API, and a separate application, built with a framework of your choice, displays it on a website, an app or any other channel.',
      ),
      h2('What a traditional CMS does well'),
      ul(
        'Fast to start: themes and plugins give you a working site in days.',
        'One system to learn, host and update.',
        'A familiar editing experience, often with live visual editing.',
        'Lower initial cost for simple brochure sites and blogs.',
      ),
      p(
        'For a small company that needs a website with a few pages and a blog, a well-maintained traditional CMS is often the right answer. There is no virtue in complexity you do not need.',
      ),
      h2('Where a headless CMS pays off'),
      ul(
        'The same content appears in more than one place: a website, a mobile app, in-store screens.',
        'The website needs a custom design or demanding performance that a theme cannot deliver.',
        'Developers want to use modern tooling, automated tests and a proper release process.',
        'Security matters: the public site can be static or server rendered, with the admin kept separate.',
        'Content has structure, such as products, locations, people and case studies that relate to each other.',
      ),
      h2('The costs that people forget'),
      p(
        'Headless gives you freedom, and freedom has a price. Someone must build and maintain the frontend. Features that a traditional CMS provides out of the box, such as previews, redirects, forms and search, either come from the headless platform or must be built. The initial project is usually larger and costs more.',
      ),
      p(
        'Traditional systems have hidden costs of their own. Plugins need updates, and each update carries some risk. Performance often depends on caching layers added after the fact. Customising a theme far from its original design can become harder than building from scratch.',
      ),
      h2('Do not skip the editing experience'),
      p(
        'Whichever you choose, the people who edit the site every week matter more than the architecture diagram. In our experience, projects succeed when editors can preview changes, understand what each field does, and cannot accidentally break the layout. A headless setup with a poor admin is worse than a simple traditional CMS that editors enjoy.',
      ),
      p(
        'Look for draft and publish states, role-based access, required alt text for images and clear validation messages. These small details decide whether the system is used with confidence.',
      ),
      h2('A quick way to decide'),
      ul(
        'Choose traditional if you need a simple site soon, have a small budget and little need for custom design.',
        'Choose headless if content will be reused across channels, or the site is a core part of your product or brand.',
        'Consider a hybrid: a CMS that includes its own admin and API inside your application, so you get structured content and one codebase.',
      ),
      h2('Conclusion'),
      p(
        'Headless is not the future and traditional is not the past. They are tools, and the better one is the one that matches your content, your team and your goals. If you are weighing the options, ',
        { link: '/services/cms-and-headless-cms-solutions', text: 'read about our CMS work' },
        ' or ',
        { link: '/contact', text: 'get in touch' },
        ' for an honest recommendation.',
      ),
    ),
  },
  {
    slug: 'why-website-performance-matters-for-conversion',
    title: 'Why Website Performance Matters for Conversion',
    excerpt:
      'Slow pages cost you visitors, search visibility and sales. Learn which metrics to track and the fixes that usually make the biggest difference.',
    author: 'Daniel Reyes',
    categories: ['Engineering'],
    cover: 'postPerformance',
    publishedAt: '2026-05-14T08:00:00.000Z',
    seo: {
      title: 'Why Website Performance Matters for Conversion',
      description:
        'Learn how page speed affects conversion and search rankings, which Core Web Vitals to track and the practical fixes that make websites faster.',
    },
    content: doc(
      p(
        'A visitor decides quickly whether a website is worth their time. If the page jumps around as it loads, or the button they tap does nothing for a second, trust drops. Performance is not only a technical concern. It is part of the customer experience, and it affects how many people complete the action you built the site for.',
      ),
      h2('What performance changes for the business'),
      ul(
        'Conversion: people finish forms, checkouts and sign-ups more often on fast, stable pages.',
        'Search visibility: Google uses page experience signals, including Core Web Vitals, as part of how it ranks results.',
        'Reach: many visitors use mid-range phones on mobile networks, not a developer laptop on office Wi-Fi.',
        'Cost: efficient pages use less bandwidth and server time.',
      ),
      h2('The three metrics to know'),
      p(
        'Google’s Core Web Vitals describe what visitors actually feel. Each has a published threshold for a good experience, measured at the 75th percentile of real visits.',
      ),
      ul(
        'Largest Contentful Paint (LCP): how long the main content takes to appear. Good is 2.5 seconds or less.',
        'Interaction to Next Paint (INP): how quickly the page responds when someone taps or clicks. Good is 200 milliseconds or less.',
        'Cumulative Layout Shift (CLS): how much the layout moves unexpectedly. Good is 0.1 or less.',
      ),
      p(
        'Measure with both lab tools such as Lighthouse and real-user data from your analytics or the Chrome User Experience Report. Lab tests help you debug. Real-user data tells you what customers experience.',
      ),
      h2('Fixes that usually matter most'),
      h3('Images'),
      p(
        'Images are the most common cause of slow pages. Serve modern formats, set explicit width and height so the layout does not shift, and load images below the fold lazily. The hero image, which is often the LCP element, should load early and at the right size.',
      ),
      h3('JavaScript'),
      p(
        'Every script has a cost on the device that runs it. Remove libraries you do not use, load third-party scripts such as chat widgets and tag managers after the page is usable, and render as much as possible on the server so the browser has less to do.',
      ),
      h3('Fonts and layout'),
      p(
        'Host fonts yourself, use a small number of weights and let text show immediately with a fallback font. Reserve space for banners, embeds and ads so nothing pushes content around.',
      ),
      h3('Caching and delivery'),
      p(
        'Serve pages and assets from a content delivery network close to the visitor. Cache what does not change often, and revalidate pages when content changes rather than rebuilding everything.',
      ),
      h2('Make speed a habit, not a project'),
      p(
        'Performance degrades gradually. A new marketing script here and a larger image there, and a fast site becomes a slow one. Set a budget for page weight and the Core Web Vitals, check it in your deployment pipeline and review it whenever a new feature is added.',
      ),
      h2('Conclusion'),
      p(
        'Faster pages help more visitors reach the goal you set for them. Start by measuring, fix the largest images and scripts first, and keep watching. If you would like a performance review of your site, ',
        { link: '/contact', text: 'contact the studio' },
        '.',
      ),
    ),
  },
  {
    slug: 'building-scalable-apis-for-modern-applications',
    title: 'Building Scalable APIs for Modern Applications',
    excerpt:
      'Scalability is mostly about good design choices made early. Learn the practices that keep an API fast, safe to change and easy for other teams to use.',
    author: 'Daniel Reyes',
    categories: ['Engineering'],
    cover: 'postApis',
    publishedAt: '2026-06-18T09:30:00.000Z',
    seo: {
      title: 'Building Scalable APIs for Modern Applications',
      description:
        'Practical guidance on API design: clear contracts, pagination, caching, rate limits and observability that keep your API fast and safe to change.',
    },
    content: doc(
      p(
        'An API is a promise. Web apps, mobile apps and partner systems all rely on it behaving the same way tomorrow as it does today. A scalable API is not only one that handles heavy traffic. It is one that stays fast, understandable and safe to change as the number of users, features and consumers grows.',
      ),
      h2('Design the contract first'),
      p(
        'Write down what each endpoint accepts and returns before writing the code. A specification such as OpenAPI serves as documentation, a basis for generated clients and a way to review design decisions with the people who will use the API. Agree on naming, error formats and status codes once, and apply them everywhere.',
      ),
      ul(
        'Use consistent resource names and HTTP methods.',
        'Return errors in one structure, with a stable code and a human-readable message.',
        'Validate every input on the server, whatever the client already checked.',
        'Version the API so that a breaking change does not break existing clients.',
      ),
      h2('Keep responses small and predictable'),
      p(
        'Large, unbounded responses are a common cause of slow APIs. Paginate every list endpoint from the start. Cursor-based pagination holds up better than page numbers when data changes while users are reading it. Allow clients to request only the fields they need, and avoid returning deeply nested data by default.',
      ),
      h2('Design the data layer with care'),
      p(
        'Most API performance problems are database problems. Index the columns that queries filter and sort on. Watch for queries that run once per item in a list. Look at actual query plans before adding hardware. A single missing index can cost more than a server upgrade saves.',
      ),
      p(
        'Cache carefully. Caching read-heavy, rarely changing data can remove a great deal of load, but stale data causes confusing bugs. Decide for each cache how long data may be old and how it is cleared when it changes.',
      ),
      h2('Protect the system'),
      ul(
        'Authenticate every request and check permissions for each resource, not only each route.',
        'Apply rate limits so one noisy client cannot slow the others.',
        'Set timeouts on calls to other services, and retry only requests that are safe to repeat.',
        'Move slow work, such as sending emails or generating reports, to background jobs.',
      ),
      h2('Make failures visible'),
      p(
        'You cannot improve what you cannot see. Log each request with a correlation identifier so you can follow it through services. Track request rate, error rate and response time for every endpoint, and alert on trends rather than single events. Never write passwords, tokens or personal data to logs.',
      ),
      h2('Change without breaking'),
      p(
        'Over time, an API changes. Add new fields rather than altering existing ones. Announce deprecations early, support the old version for a stated period and watch usage until it drops to zero. Automated contract tests catch accidental breaking changes before they reach production.',
      ),
      h2('Conclusion'),
      p(
        'Scalable APIs come from habits more than from technology: a clear contract, bounded responses, a well-designed database, protection against overload and good visibility. If your API is slow, hard to change or poorly documented, our ',
        { link: '/services/api-and-backend-engineering', text: 'backend engineering service' },
        ' is a good place to start.',
      ),
    ),
  },
]
