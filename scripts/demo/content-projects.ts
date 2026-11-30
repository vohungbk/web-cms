import type { ImageKey } from './catalogue'
import { doc, h3, p, ul } from './richtext'

const NOTE =
  'Illustrative results for a fictional demo project. These figures are examples, not outcomes from a real client.'

type ProjectSeed = {
  slug: string
  title: string
  industry: string
  summary: string
  cover: ImageKey
  gallery: ImageKey[]
  technologies: string[]
  featured: boolean
  publishedAt: string
  challenge: ReturnType<typeof doc>
  solution: ReturnType<typeof doc>
  outcome: ReturnType<typeof doc>
  seo: { title: string; description: string }
}

export const PROJECTS: ProjectSeed[] = [
  {
    slug: 'fintech-saas-dashboard',
    title: 'Fintech SaaS Dashboard',
    industry: 'Fintech',
    summary:
      'A finance dashboard for a fictional lending startup, bringing accounts, cash flow and repayment risk into one clear view for small business owners.',
    cover: 'projectFintech',
    gallery: ['projectFintechA', 'projectFintechB'],
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Stripe', 'Tailwind CSS'],
    featured: true,
    publishedAt: '2026-10-14T09:00:00.000Z',
    challenge: doc(
      p(
        'Industry: financial technology. Client: Harbor Ledger, a fictional small business lender.',
      ),
      p(
        'Business owners used Harbor Ledger to borrow, but tracked repayments in spreadsheets. Support received repeated questions about balances and due dates, and the product team had no view of which accounts were drifting towards late payment.',
      ),
      p(
        'The existing portal was built in pieces over several years. Each screen used a different table and a different idea of what a balance meant.',
      ),
    ),
    solution: doc(
      p(
        'We designed a single dashboard around three questions an owner asks every week: what do I owe, what is coming in, and am I on track? The same data model feeds the owner view and an internal risk view.',
      ),
      h3('Key features'),
      ul(
        'Cash flow overview with a rolling 12-week forecast.',
        'Repayment schedule with reminders and one-click early payment.',
        'Account health score with a plain explanation of what changed.',
        'Role-based access for owners, accountants and internal analysts.',
        'CSV and PDF export of statements for bookkeeping.',
      ),
      p(
        'The application uses server rendering for first load speed, a typed API layer and an audit log for every balance change.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Support tickets about balances: down about 40 percent in the first quarter.',
        'Customers who set up payment reminders: about 70 percent.',
        'Dashboard load time on a mid-range phone: under 2 seconds.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'Fintech SaaS Dashboard Case Study | Northstar Digital Studio',
      description:
        'How we designed and built a clear finance dashboard for a fictional lender, with cash flow forecasts, repayment reminders and role-based access.',
    },
  },
  {
    slug: 'healthcare-appointment-platform',
    title: 'Healthcare Appointment Platform',
    industry: 'Healthcare',
    summary:
      'An appointment booking platform for a fictional multi-clinic group, with live availability, reminders and a simple view for front-desk staff.',
    cover: 'projectHealth',
    gallery: ['projectHealthA', 'projectHealthB'],
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Payload CMS', 'Twilio'],
    featured: true,
    publishedAt: '2026-09-22T09:00:00.000Z',
    challenge: doc(
      p('Industry: healthcare. Client: Meridian Care Group, a fictional network of six clinics.'),
      p(
        'Patients booked by phone. Front-desk staff juggled paper calendars, and about one in ten appointments ended without the patient attending. Clinics could not see each other’s availability, so patients were rarely offered a closer or earlier slot.',
      ),
    ),
    solution: doc(
      p(
        'We built a booking platform that shows real availability across clinics and sends reminders by text and email. Front-desk staff manage everything from one calendar view, and clinicians control their own working hours.',
      ),
      h3('Key features'),
      ul(
        'Online booking with live availability, by clinic, service and clinician.',
        'Automatic reminders and one-tap rescheduling.',
        'Waiting list that offers a freed slot to the next patient.',
        'Staff calendar with colour-coded appointment types.',
        'Editable clinic pages and service descriptions through the CMS.',
      ),
      p(
        'Personal data is limited to what booking needs. Access is role based and every view of a patient record is logged.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Missed appointments: down from about 10 percent to about 6 percent.',
        'Bookings made online outside opening hours: about 35 percent.',
        'Front-desk time spent on scheduling calls: down by about a third.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'Healthcare Appointment Platform Case Study | Northstar',
      description:
        'A fictional case study of an appointment platform for a multi-clinic group: live availability, reminders and a simple calendar for front-desk staff.',
    },
  },
  {
    slug: 'ecommerce-storefront',
    title: 'E-commerce Storefront',
    industry: 'E-commerce',
    summary:
      'A fast headless storefront for a fictional home goods brand, with a flexible catalogue, a short checkout and a CMS that merchandisers can run themselves.',
    cover: 'projectShop',
    gallery: ['projectShopA', 'projectShopB'],
    technologies: ['Next.js', 'TypeScript', 'Payload CMS', 'Stripe', 'Vercel'],
    featured: true,
    publishedAt: '2026-08-18T09:00:00.000Z',
    challenge: doc(
      p('Industry: retail and e-commerce. Client: Oakline Home, a fictional home goods brand.'),
      p(
        'The brand’s storefront was slow on mobile, where most of its visitors browse. Merchandisers waited on developers to change a homepage banner, and the checkout asked for the same details on three separate screens.',
      ),
    ),
    solution: doc(
      p(
        'We rebuilt the storefront as a headless site. Product data stays in the commerce system, while pages, collections and campaigns are edited in a CMS built for the merchandising team.',
      ),
      h3('Key features'),
      ul(
        'Product listing with filters that update without a full page load.',
        'Campaign pages composed from reusable blocks, with draft and scheduled publishing.',
        'One-page checkout with saved details and express payment options.',
        'Image optimisation and static rendering for catalogue pages.',
        'Structured data on products for richer search results.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Mobile page load time: from about 5 seconds to about 1.8 seconds.',
        'Checkout completion rate: up about 18 percent.',
        'Time to launch a new campaign page: from days to under an hour.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'E-commerce Storefront Case Study | Northstar Digital Studio',
      description:
        'A fictional headless storefront for a home goods brand: faster mobile pages, a shorter checkout and a CMS that merchandisers run without developers.',
    },
  },
  {
    slug: 'real-estate-listing-platform',
    title: 'Real Estate Listing Platform',
    industry: 'Real Estate',
    summary:
      'A property listing platform for a fictional regional agency, with map search, saved searches and an import tool that keeps listings in sync.',
    cover: 'projectRealEstate',
    gallery: ['projectRealEstateA', 'projectRealEstateB'],
    technologies: ['Next.js', 'TypeScript', 'PostgreSQL', 'Mapbox', 'Node.js'],
    featured: true,
    publishedAt: '2026-07-09T09:00:00.000Z',
    challenge: doc(
      p('Industry: real estate. Client: Larkspur Homes, a fictional regional agency.'),
      p(
        'Listings were typed into the website by hand after they were entered in the agency’s internal system. Prices and availability were often out of date, and buyers could not search by area on a map.',
      ),
    ),
    solution: doc(
      p(
        'We connected the platform to the agency’s listing feed and built a search experience around the map. Agents review imported listings and add the descriptions and photos that sell a property.',
      ),
      h3('Key features'),
      ul(
        'Map and list search with filters for price, size, rooms and area.',
        'Saved searches with email alerts for new matches.',
        'Automated nightly import with a review queue for changes.',
        'Property pages with photo galleries, floor plans and an enquiry form.',
        'Agent profiles and neighbourhood guides managed in the CMS.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Listings that match the internal system: about 99 percent, checked nightly.',
        'Enquiries per listing: up about 25 percent.',
        'Agent time spent on listing data entry: down by about half.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'Real Estate Listing Platform Case Study | Northstar',
      description:
        'A fictional property platform with map search, saved searches and a nightly listing import that keeps prices and availability accurate.',
    },
  },
  {
    slug: 'logistics-management-system',
    title: 'Logistics Management System',
    industry: 'Logistics',
    summary:
      'An operations system for a fictional regional carrier: shipment tracking, route planning and driver updates in one place.',
    cover: 'projectLogistics',
    gallery: ['projectLogisticsA', 'projectLogisticsB'],
    technologies: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
    featured: false,
    publishedAt: '2026-06-02T09:00:00.000Z',
    challenge: doc(
      p('Industry: logistics. Client: Tidewater Freight, a fictional regional carrier.'),
      p(
        'Dispatchers planned routes in spreadsheets and updated customers by phone. Drivers confirmed deliveries on paper, so proof of delivery reached the office a day late and disputes were slow to settle.',
      ),
    ),
    solution: doc(
      p(
        'We built an operations system with a dispatcher console and a lightweight driver app. Every status change is recorded once and appears everywhere it is needed, from the customer tracking link to the invoice.',
      ),
      h3('Key features'),
      ul(
        'Shipment tracking with a public link for customers.',
        'Route planning that groups stops by area and time window.',
        'Driver app with offline mode, photo proof of delivery and signatures.',
        'Exception alerts for delays, failed deliveries and damaged goods.',
        'Weekly operations reports exported to spreadsheets.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Proof of delivery available within minutes instead of the next day.',
        'Customer status calls: down about 50 percent.',
        'Planned routes per dispatcher per day: up about 30 percent.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'Logistics Management System Case Study | Northstar',
      description:
        'A fictional operations system for a regional carrier with shipment tracking, route planning and a driver app that works offline.',
    },
  },
  {
    slug: 'corporate-website-and-cms',
    title: 'Corporate Website & CMS',
    industry: 'Corporate',
    summary:
      'A multi-language corporate website for a fictional engineering firm, with a block-based CMS that lets the communications team publish without developers.',
    cover: 'projectCorporate',
    gallery: ['projectCorporateA', 'projectCorporateB'],
    technologies: ['Next.js', 'Payload CMS', 'TypeScript', 'PostgreSQL', 'Vercel'],
    featured: false,
    publishedAt: '2026-04-27T09:00:00.000Z',
    challenge: doc(
      p('Industry: professional services. Client: Brightwater Engineering, a fictional firm.'),
      p(
        'The firm’s website was a collection of pages built by three different agencies. Content was out of date, the site was slow, and the communications team needed developer help to publish a news item.',
      ),
    ),
    solution: doc(
      p(
        'We rebuilt the site on a shared design system and a CMS with page blocks. Editors assemble pages from approved components, preview them and publish when they are ready.',
      ),
      h3('Key features'),
      ul(
        'Block-based page builder with hero, text, image, team and call-to-action blocks.',
        'News, case studies and a people directory with relationships between them.',
        'Draft, preview and scheduled publishing with role-based approval.',
        'Search-friendly structure with metadata, sitemap and redirects from the old URLs.',
        'English and German content with a language switcher.',
      ),
    ),
    outcome: doc(
      h3('Illustrative results'),
      ul(
        'Time to publish a news item: from about two days to about twenty minutes.',
        'Largest Contentful Paint on key pages: under 2 seconds.',
        'Organic search traffic kept at launch with a full redirect map.',
      ),
      p(NOTE),
    ),
    seo: {
      title: 'Corporate Website & CMS Case Study | Northstar Digital',
      description:
        'A fictional corporate website with a block-based CMS, multi-language content and fast publishing for a communications team.',
    },
  },
]
