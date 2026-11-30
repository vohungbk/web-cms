import { doc, h2, h3, ol, p, ul } from './richtext'
import type { PostSeed } from './posts-types'

export const POSTS_B: PostSeed[] = [
  {
    slug: 'a-practical-guide-to-nextjs-for-business-websites',
    title: 'A Practical Guide to Next.js for Business Websites',
    excerpt:
      'What Next.js offers a company website, when it is a good fit and how to set up rendering, content and SEO so the site stays fast and easy to maintain.',
    author: 'Daniel Reyes',
    categories: ['Engineering', 'CMS & Content'],
    cover: 'postNextjs',
    publishedAt: '2026-08-06T08:30:00.000Z',
    seo: {
      title: 'A Practical Guide to Next.js for Business Websites',
      description:
        'How to use Next.js for a business website: rendering choices, content management, SEO basics and performance habits that keep the site fast.',
    },
    content: doc(
      p(
        'Next.js is a React framework that handles routing, rendering and many performance details for you. Many teams know it from large web applications, but it suits business websites just as well. A company site has pages that rarely change, content that editors update, and a strong need for good search visibility and speed. Those are exactly the problems the framework was built around.',
      ),
      h2('Why teams choose it for company sites'),
      ul(
        'Pages can be rendered on the server, so visitors and search engines receive complete HTML.',
        'Built-in image handling resizes and lazy-loads images with fewer layout shifts.',
        'File-based routing keeps the structure of the site easy to read.',
        'One codebase serves public pages, API routes and, if you want, a CMS admin.',
        'A large community means good documentation and many available developers.',
      ),
      h2('Pick the right rendering for each page'),
      p(
        'The most useful idea to understand is that you do not need to choose one rendering style for the whole site. You choose per page, based on how often its content changes.',
      ),
      ul(
        'Static pages: built ahead of time and served from a CDN. Ideal for About, Services and landing pages.',
        'Revalidated pages: static, but refreshed in the background after a set time or when an editor publishes. A good default for blog posts and project pages.',
        'Dynamic pages: rendered for each request. Use for personalised or real-time content.',
      ),
      p(
        'For most business websites, nearly every page can be static or revalidated. That is why they can be so fast: the server does little work when a visitor arrives.',
      ),
      h2('Connect a content management system'),
      p(
        'Editors should never need to edit code to change a headline. Pair Next.js with a CMS that gives them structured fields, previews and a publish button. When an editor publishes, the page is revalidated and the change is live within moments. Model the content around what the business needs, such as pages, services, projects and posts, and keep presentation in the code.',
      ),
      h2('Get the SEO basics right'),
      ol(
        'Give every page a unique title and description, with sensible defaults where an editor leaves them blank.',
        'Use one h1 per page and a logical heading order.',
        'Generate a sitemap and a robots file, and avoid indexing staging environments.',
        'Set canonical URLs and social sharing images.',
        'Add structured data where it helps, such as articles and organisation details.',
      ),
      h2('Keep the site fast'),
      h3('Use the image component'),
      p(
        'Serve images through the framework’s image component, with explicit dimensions. This prevents layout shift and delivers a size suited to each device.',
      ),
      h3('Send less JavaScript'),
      p(
        'Server Components render on the server and send no component code to the browser. Add client components only where you need interaction, such as a menu or a form. Smaller bundles load and respond faster on slower phones.',
      ),
      h3('Measure after every release'),
      p(
        'Run Lighthouse in your build pipeline and watch Core Web Vitals in production. A site that was fast at launch can drift, so make checking part of the routine.',
      ),
      h2('When Next.js is not the right choice'),
      p(
        'If your site is a handful of static pages that change twice a year, a simpler static site or a hosted builder may serve you better. If your team has no JavaScript experience and no plans to hire it, a managed platform may reduce risk. Choose the framework because it fits, not because it is popular.',
      ),
      h2('Conclusion'),
      p(
        'Used well, Next.js gives a business website speed, search-friendly pages and a smooth editing workflow. If you are planning a new site or a rebuild, ',
        { link: '/services/web-development', text: 'see how we approach web development' },
        '.',
      ),
    ),
  },
  {
    slug: 'ux-principles-that-improve-saas-product-adoption',
    title: 'UX Principles That Improve SaaS Product Adoption',
    excerpt:
      'People sign up for a trial and then disappear. These UX principles help new users reach their first useful result sooner and keep coming back.',
    author: 'Priya Nair',
    categories: ['Product & UX'],
    cover: 'postUx',
    publishedAt: '2026-09-10T09:00:00.000Z',
    seo: {
      title: 'UX Principles That Improve SaaS Product Adoption',
      description:
        'Practical UX principles for SaaS: guide users to their first win, reduce friction in onboarding, write clear interface text and measure what matters.',
    },
    content: doc(
      p(
        'Many SaaS products have a familiar pattern. Signups look healthy, but a large share of new users never come back after the first session. The product may be capable, yet people could not see how it would help them. Adoption is largely a design problem, and a few principles go a long way.',
      ),
      h2('1. Help users reach a first win quickly'),
      p(
        'Identify the moment when a new user first sees the value of your product. For a project tool it might be creating a task and assigning it. For an analytics tool it is seeing their own data in a chart. Then shorten the path to that moment. Remove optional questions from sign-up, pre-fill what you can and offer sample data so that users can explore before they commit effort.',
      ),
      h2('2. Show the next step, not every step'),
      p(
        'A blank screen with fifty options is intimidating. Show the single most useful next action and hide advanced features until they are relevant. A short checklist, with progress that the user can see, works better than a long tour that they will skip. Let people dismiss guidance and return to it later.',
      ),
      h2('3. Write interface text like a person'),
      ul(
        'Use the words your customers use, not internal terms.',
        'Make button labels describe the result: “Send invoice” beats “Submit”.',
        'Write error messages that say what happened and how to fix it.',
        'Explain empty states and tell people what to do next.',
      ),
      h2('4. Reduce friction in common tasks'),
      p(
        'Observe real users completing your five most frequent tasks. Count the clicks, the fields and the moments of hesitation. Teams are often surprised that a task they consider simple takes a new user several attempts. Fix the biggest friction first: unclear labels, hidden actions and forms that ask for more than they need.',
      ),
      h2('5. Be consistent'),
      p(
        'Consistency lets people apply what they learned on one screen to the next. Use the same component for the same job, the same words for the same action and the same placement for primary buttons. A shared design system makes this easier to sustain as the product and the team grow.',
      ),
      h2('6. Design for every user'),
      p(
        'Accessible products are easier for everyone to use. Keep sufficient colour contrast, make every action available by keyboard, provide visible focus states and label form fields. Do not rely on colour alone to show status. These practices also protect you from legal and reputational risk.',
      ),
      h2('7. Measure behaviour, then ask why'),
      p(
        'Track how many users reach the first win, how long it takes and where they stop. Numbers show where the problem is. Short interviews and session recordings show why. Combine the two, change one thing at a time and check whether the number moves.',
      ),
      h3('A simple adoption review'),
      ol(
        'Define the first win for each type of user.',
        'Map the steps from sign-up to that moment.',
        'Test the path with five people who have never seen the product.',
        'Fix the largest obstacle, release and measure again.',
      ),
      h2('Conclusion'),
      p(
        'Adoption improves when users understand the product quickly, succeed at the first task and feel respected by the interface. If you want a fresh review of your onboarding or a design system for your product, see our ',
        { link: '/services/ui-ux-design', text: 'UI/UX design service' },
        '.',
      ),
    ),
  },
  {
    slug: 'how-to-plan-a-successful-website-redesign',
    title: 'How to Plan a Successful Website Redesign',
    excerpt:
      'A redesign should solve business problems, not just refresh the look. Use this checklist to set goals, protect search traffic and launch without surprises.',
    author: 'Amara Okafor',
    categories: ['Strategy', 'Product & UX'],
    cover: 'postRedesign',
    publishedAt: '2026-10-08T08:30:00.000Z',
    seo: {
      title: 'How to Plan a Successful Website Redesign',
      description:
        'A step-by-step plan for a website redesign: define goals, audit content, protect SEO with redirects, test with users and launch with confidence.',
    },
    content: doc(
      p(
        'Redesign projects often begin with the sentence “our website looks old”. That may be true, but a new look alone rarely changes results. The redesigns that pay off start with a clear problem, protect what already works and treat launch as the middle of the project, not the end.',
      ),
      h2('Step 1: Define what success means'),
      p(
        'Write down the two or three outcomes you expect. Perhaps you want more enquiries from qualified buyers, shorter support queues or faster publishing for your team. Give each a baseline from today and a target. Without numbers, every opinion about the design carries equal weight, and the project drifts.',
      ),
      h2('Step 2: Learn from the current site'),
      ul(
        'Review analytics: which pages bring traffic, and which lead to enquiries?',
        'Read search data: which queries bring people to you?',
        'Talk to customers and to your sales and support teams about what visitors ask.',
        'Run a content audit: keep, improve, merge or remove each page.',
      ),
      p(
        'Many companies discover that a small share of pages deliver most of the value. These are the pages to protect and improve first.',
      ),
      h2('Step 3: Protect your search traffic'),
      p(
        'A redesign is the most common cause of lost search rankings. Prevent it with a plan from the start. Keep URLs the same where you can. Where they change, map every old address to its new one with a permanent redirect. Preserve page titles, headings and the text that already ranks, unless you are improving it on purpose. Test redirects on a staging copy before launch.',
      ),
      h2('Step 4: Design from content and tasks'),
      p(
        'Design with real content, not placeholder text, so you can see how long headlines and descriptions behave. Begin with what visitors need to do: understand your offer, compare options, contact you. Then arrange the pages to make those tasks easy. Test a clickable prototype with five or six people before development begins. It is far cheaper to change a design than finished code.',
      ),
      h2('Step 5: Build for the people who edit'),
      p(
        'A site that only developers can update decays. Choose a content management approach where editors can safely change text, images and page blocks, preview their work and publish. Write a short editing guide and train the team before launch.',
      ),
      h2('Step 6: Launch with a checklist'),
      ol(
        'Test on real phones, tablets and common browsers.',
        'Check forms, tracking and email delivery.',
        'Verify redirects, the sitemap and that search engines are allowed to index the new site.',
        'Run accessibility and performance checks.',
        'Plan the release for a quiet period and keep a rollback ready.',
      ),
      h2('Step 7: Measure and keep improving'),
      p(
        'Compare the new site with your baseline after two and eight weeks. Fix what the data and early feedback show. A redesign is a good starting point for continuous improvement, not a finished object.',
      ),
      h2('Conclusion'),
      p(
        'A successful redesign is planned around goals, evidence and the people who use and maintain the site. If you are preparing one, ',
        { link: '/contact', text: 'talk to the studio' },
        ' about a discovery workshop.',
      ),
    ),
  },
  {
    slug: 'from-mvp-to-saas-product-a-practical-development-roadmap',
    title: 'From MVP to SaaS Product: A Practical Development Roadmap',
    excerpt:
      'Launching an MVP is the beginning. This roadmap shows how to harden the product, add billing and reliability, and grow without losing speed.',
    author: 'Lucas Bernard',
    categories: ['Strategy', 'Engineering'],
    cover: 'postMvp',
    publishedAt: '2026-11-12T09:00:00.000Z',
    seo: {
      title: 'From MVP to SaaS Product: A Practical Roadmap',
      description:
        'A practical roadmap for turning an MVP into a reliable SaaS product: validate demand, harden the platform, add billing and scale with a plan.',
    },
    content: doc(
      p(
        'A minimum viable product exists to answer one question: will anyone use this and value it? Once the answer is yes, a different job begins. The product must become reliable, secure and sustainable, usually while customers are already depending on it. This roadmap describes how teams make that move without stopping delivery.',
      ),
      h2('Phase 1: Validate before you invest'),
      p(
        'Resist the urge to build more until you know what the early users value. Talk to them. Watch where they stall. Track a small set of measures, such as how many reach the first useful result, how many return in the second week and how many would be disappointed if the product disappeared. Decide which two or three features actually carry the product.',
      ),
      h2('Phase 2: Stabilise the foundation'),
      p(
        'MVPs are written quickly, and shortcuts are normal. Before adding many features, pay down the debt that threatens trust.',
      ),
      ul(
        'Add automated tests for the paths that matter most: sign-up, payment and the core workflow.',
        'Set up separate environments for development, staging and production.',
        'Automate deployment, so a release is a routine event and not a risky one.',
        'Add error tracking, uptime checks and basic alerts.',
        'Take regular, tested backups of your data.',
      ),
      h2('Phase 3: Make it a business'),
      p('A SaaS product needs the machinery that supports paying customers.'),
      ul(
        'Subscription billing with plans, invoices, failed payment handling and tax details.',
        'Accounts, teams and roles, so customers can invite colleagues and control access.',
        'An admin area for your own team to support customers.',
        'Clear terms, a privacy policy and a way for customers to export or delete their data.',
      ),
      h2('Phase 4: Security and trust'),
      p(
        'Customers store their work in your product, so they expect you to protect it. Enforce strong authentication, offer two-factor sign-in, keep dependencies updated and validate all input on the server. Review who in your team can reach production data and keep a record of changes. If you sell to larger companies, you will be asked about audits and certifications, so start documenting your practices early.',
      ),
      h2('Phase 5: Scale with evidence'),
      p(
        'Scale the parts of the system that measurements show are under strain. Add database indexes, caching and background jobs when real traffic points to them. Splitting the application into separate services is rarely needed early and brings real cost, so do it only when team size or load requires it.',
      ),
      h3('A sensible sequence'),
      ol(
        'Confirm demand and the features that matter.',
        'Stabilise: tests, environments, deployments and monitoring.',
        'Add billing, accounts and admin tools.',
        'Strengthen security and document your practices.',
        'Improve performance and architecture where data shows pressure.',
      ),
      h2('Keep a delivery rhythm'),
      p(
        'Hardening should not freeze the roadmap. Reserve a fixed share of each cycle, often around a fifth, for technical improvements, and keep releasing customer-facing work in small steps. Small releases are easier to test and easier to undo.',
      ),
      h2('Conclusion'),
      p(
        'The road from MVP to SaaS product is a series of deliberate steps: validate, stabilise, monetise, secure and scale. You do not need to do everything at once, but you do need to do it in a sensible order. To plan your next stage with a senior team, see our ',
        { link: '/services/saas-product-development', text: 'SaaS product development service' },
        '.',
      ),
    ),
  },
]
