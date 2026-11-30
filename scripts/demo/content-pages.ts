import type { ImageKey } from './catalogue'
import { bullets, doc, h2, p } from './richtext'

export const DEMO_SITE_NAME = 'Northstar Digital Studio'
export const DEMO_EMAIL = 'hello@example.com'

// Block types of the page builder, in the shape the seed sends. `image` is a catalogue key that
// the seed replaces with the id of the Media record.
type Rich = ReturnType<typeof doc>
export type SeedBlock =
  | {
      blockType: 'hero'
      heading: string
      subheading?: string
      image?: ImageKey
      buttonLabel?: string
      buttonLink?: string
    }
  | { blockType: 'richText'; content: Rich }
  | {
      blockType: 'imageWithText'
      image: ImageKey
      heading: string
      text: string
      imagePosition: 'left' | 'right'
    }
  | { blockType: 'servicesList'; heading?: string; mode: 'all' | 'featured' }
  | { blockType: 'featuredPosts'; heading?: string }
  | { blockType: 'cta'; heading: string; text?: string; buttonLabel: string; buttonLink: string }
  | {
      blockType: 'testimonials'
      entries: Array<{ quote: string; name: string; roleOrCompany: string }>
    }
  | { blockType: 'contactDetails' }

export type PageSeed = {
  slug: string
  title: string
  image?: ImageKey
  layout: SeedBlock[]
  seo: { title: string; description: string; image?: ImageKey }
}

const DEMO_ROLE = 'Illustrative demo testimonial'

export const PAGES: PageSeed[] = [
  {
    slug: 'home',
    title: 'Home',
    seo: {
      title: 'Northstar Digital Studio | Websites and Software Products',
      description:
        'Northstar is a digital product and web development studio. We build websites, SaaS platforms and content systems for startups and growing businesses.',
      image: 'social',
    },
    layout: [
      {
        blockType: 'hero',
        heading: 'Websites and software products that help your business grow',
        subheading:
          'Northstar is a digital product studio. We design, build and launch websites, platforms and content systems for startups and growing companies.',
        image: 'homeHero',
        buttonLabel: 'Start a project',
        buttonLink: '/contact',
      },
      {
        blockType: 'richText',
        content: doc(
          h2('A small senior team that ships'),
          p(
            'We are designers and engineers who have built products for more than a decade. You work with the people doing the work, from the first workshop to the day the product is live and after.',
          ),
          p(
            'We care about three things: clear scope, honest communication and software that your team can run without us. That is how we help companies launch faster and avoid expensive rebuilds.',
          ),
        ),
      },
      { blockType: 'servicesList', heading: 'What we do', mode: 'all' },
      {
        blockType: 'imageWithText',
        image: 'homeWhy',
        heading: 'Why teams choose Northstar',
        text: 'Senior people work on every project, with no handoff from a salesperson to a junior team. Each phase has a fixed scope and a working preview every two weeks. Accessibility, speed and search visibility are built in from the start, and you receive documentation, tests and training so that you are never locked in. We explain the trade-offs in plain language and give you a clear recommendation.',
        imagePosition: 'left',
      },
      {
        blockType: 'imageWithText',
        image: 'homeProcess',
        heading: 'How we work: from workshop to launch',
        text: 'We begin with a short workshop to agree goals, users, scope and risks. We then design the key flows and test them with real users before development. Building happens in two-week cycles, each ending with a working preview. Launch includes testing, content migration and a release with a rollback plan, and afterwards we support and improve the product based on how people use it.',
        imagePosition: 'right',
      },
      {
        blockType: 'testimonials',
        entries: [
          {
            quote:
              'The team turned a vague idea into a clear plan in two weeks. We knew what we were building, what it would cost and what could wait.',
            name: 'Elena Marsh',
            roleOrCompany: `${DEMO_ROLE}, fictional founder`,
          },
          {
            quote:
              'Our editors publish new pages on their own now. We used to wait days for a developer to change a headline.',
            name: 'Tomas Alvarez',
            roleOrCompany: `${DEMO_ROLE}, fictional marketing lead`,
          },
          {
            quote:
              'Clear weekly demos and no surprises. The hand-over documentation was good enough for a new engineer to start in a day.',
            name: 'Grace Whitfield',
            roleOrCompany: `${DEMO_ROLE}, fictional product manager`,
          },
        ],
      },
      { blockType: 'featuredPosts', heading: 'Latest from the blog' },
    ],
  },
  {
    slug: 'about',
    title: 'About Northstar Digital Studio',
    seo: {
      title: 'About Northstar Digital Studio',
      description:
        'Meet the studio: our mission, working principles and the senior team that designs, builds and supports websites and software products.',
      image: 'aboutStory',
    },
    layout: [
      {
        blockType: 'hero',
        heading: 'A studio built around clear thinking and careful craft',
        subheading:
          'Northstar Digital Studio helps startups and growing businesses build websites, platforms and software products that are fast, usable and ready to grow.',
      },
      {
        blockType: 'imageWithText',
        image: 'aboutStory',
        heading: 'Our story',
        text: 'Northstar began with a simple frustration: good ideas were being lost to unclear scope, slow handovers and software that nobody could maintain. We started the studio to work differently. A small senior team, a short feedback loop and a promise to leave clients with something they understand. Today we work with founders, marketing teams and product leaders across several industries.',
        imagePosition: 'left',
      },
      {
        blockType: 'richText',
        content: doc(
          h2('Mission and vision'),
          p(
            'Our mission is to help businesses turn ideas into dependable digital products, without waste and without jargon.',
          ),
          p(
            'Our vision is a web where small and growing companies have the same quality of design and engineering as the largest ones, and where the people who run a site can change it with confidence.',
          ),
        ),
      },
      {
        blockType: 'richText',
        content: doc(
          h2('How we work: our principles'),
          ...bullets(
            'Clarity first. We write down goals, scope and decisions so everyone shares the same picture.',
            'Small steps, real software. You see working results every two weeks, not a big reveal at the end.',
            'Quality is not optional. Accessibility, performance and security are part of every estimate.',
            'Own your product. You keep the code, the documentation and the knowledge.',
            'Honest advice. If a simpler option serves you better, we will say so.',
          ),
        ),
      },
      {
        blockType: 'richText',
        content: doc(
          h2('Capabilities and approach'),
          p(
            'We combine product strategy, interface design and full-stack engineering in one team. That lets us make trade-offs quickly and keep design and code aligned.',
          ),
          ...bullets(
            'Web: Next.js, React and TypeScript websites and applications.',
            'Content: Payload and other headless CMS platforms, migrations and editor training.',
            'Backend: APIs, databases, integrations and cloud infrastructure.',
            'Design: research, interface design, prototypes and design systems.',
          ),
          p(
            'Every project follows the same shape: discover, design, build, launch and grow. The details change with the product, but the discipline does not.',
          ),
        ),
      },
      {
        blockType: 'imageWithText',
        image: 'teamAmara',
        heading: 'Amara Okafor, Founder and Managing Director',
        text: 'Amara leads strategy and client partnerships. She has guided products from first prototype to paying customers and likes turning complicated requirements into a plan that fits on one page.',
        imagePosition: 'left',
      },
      {
        blockType: 'imageWithText',
        image: 'teamDaniel',
        heading: 'Daniel Reyes, Engineering Lead',
        text: 'Daniel designs the architecture and reviews the code. He is happiest when a system is simple, well tested and quiet in production, and he writes most of our technical articles.',
        imagePosition: 'left',
      },
      {
        blockType: 'imageWithText',
        image: 'teamPriya',
        heading: 'Priya Nair, Design Lead',
        text: 'Priya runs research and interface design. She builds design systems that developers enjoy using and tests ideas with real users before they become expensive.',
        imagePosition: 'left',
      },
      {
        blockType: 'imageWithText',
        image: 'teamLucas',
        heading: 'Lucas Bernard, Delivery Manager',
        text: 'Lucas keeps projects on track and communication clear. He plans each cycle with clients, tracks risks openly and makes sure every release is ready before it goes live.',
        imagePosition: 'left',
      },
    ],
  },
  {
    slug: 'services',
    title: 'Services',
    seo: {
      title: 'Services | Northstar Digital Studio',
      description:
        'Web development, SaaS product development, UI/UX design, CMS solutions, API engineering and technical consulting from a senior studio team.',
      image: 'serviceWeb',
    },
    layout: [
      {
        blockType: 'hero',
        heading: 'Services for building and growing digital products',
        subheading:
          'From a company website to a full SaaS platform, we cover design, engineering and advice. Choose one service or combine several in a single project.',
      },
      {
        blockType: 'richText',
        content: doc(
          h2('Every engagement starts the same way'),
          p(
            'We begin with a short discovery to understand your goals, your users and your constraints. You then get a written plan with scope, timeline and price for the first phase. No long contract is needed to start.',
          ),
          p(
            'Not sure which service you need? ',
            { link: '/contact', text: 'Describe the problem' },
            ' and we will recommend a starting point.',
          ),
        ),
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    seo: {
      title: 'Privacy Policy | Northstar Digital Studio',
      description:
        'How the demo website of Northstar Digital Studio handles messages sent through its contact form. Sample text to replace with your own policy.',
    },
    layout: [
      {
        blockType: 'richText',
        content: doc(
          p(
            'This is sample text for a demonstration website. Replace it with a policy that has been reviewed for your own business and the laws that apply to it. It is not legal advice.',
          ),
          h2('What we collect'),
          p(
            'When you use the contact form, we receive the name, email address and message that you type. We do not ask for anything else.',
          ),
          h2('How we use it'),
          p(
            'We use your details only to reply to your enquiry. We do not sell them and we do not use them for advertising.',
          ),
          h2('How long we keep it'),
          p(
            'Messages are stored for up to 12 months and are then deleted automatically. You can ask us to delete your message earlier.',
          ),
          h2('Contact'),
          p(
            'Questions about this policy can be sent to ',
            {
              link: `mailto:${DEMO_EMAIL}`,
              text: DEMO_EMAIL,
            },
            '.',
          ),
        ),
      },
    ],
  },
]

export const SETTINGS = {
  siteName: DEMO_SITE_NAME,
  tagline: 'Websites and software products for growing businesses',
  contactEmail: DEMO_EMAIL,
  defaultSeoTitle: 'Northstar Digital Studio | Websites and Software Products',
  defaultSeoDescription:
    'A digital product and web development studio building websites, SaaS platforms and content systems for startups and growing businesses.',
  contactCta: {
    heading: 'Have a project in mind?',
    text: 'Tell us what you want to build. We reply within two working days with honest advice and a clear next step.',
    buttonLabel: 'Contact the studio',
  },
  footer: doc(
    p(
      'Northstar Digital Studio is a fictional agency created to demonstrate this website. All people, clients and results shown are examples.',
    ),
    p(
      'Demo office: 100 Example Street, Sampleton, EX1 0AA (fictional address). Email: ',
      { link: `mailto:${DEMO_EMAIL}`, text: DEMO_EMAIL },
      '.',
    ),
    p(
      { link: '/services', text: 'Services' },
      ' | ',
      { link: '/projects', text: 'Projects' },
      ' | ',
      { link: '/blog', text: 'Blog' },
      ' | ',
      { link: '/about', text: 'About' },
      ' | ',
      { link: '/contact', text: 'Contact' },
      ' | ',
      { link: '/privacy', text: 'Privacy policy' },
    ),
  ),
}

export const CATEGORIES = [
  { slug: 'fintech', name: 'Fintech' },
  { slug: 'healthcare', name: 'Healthcare' },
  { slug: 'e-commerce', name: 'E-commerce' },
  { slug: 'real-estate', name: 'Real Estate' },
  { slug: 'logistics', name: 'Logistics' },
  { slug: 'corporate', name: 'Corporate' },
  { slug: 'engineering', name: 'Engineering' },
  { slug: 'product-and-ux', name: 'Product & UX' },
  { slug: 'cms-and-content', name: 'CMS & Content' },
  { slug: 'strategy', name: 'Strategy' },
]
