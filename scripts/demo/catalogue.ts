import type { ImageSpec } from './images'

// Every demo image: file name, alt text and how it is drawn. Content refers to an image by its key.
// File names start with "northstar-", which is how the seed recognises its own media.
export const MEDIA_PREFIX = 'northstar-'

type Entry = { file: string; alt: string; spec: ImageSpec; format?: 'jpg' | 'png' }

export const CATALOGUE = {
  logo: {
    file: 'logo-mark.png',
    format: 'png',
    alt: 'Northstar Digital Studio logo: a golden four-pointed star on an indigo square',
    spec: { motif: 'heroStar', palette: 'indigo' },
  },
  social: {
    file: 'social-share-card.jpg',
    alt: 'Abstract night sky with a large golden star and a floating interface card',
    spec: { motif: 'heroStar', palette: 'indigo', width: 1200, height: 630, variant: 1 },
  },
  homeHero: {
    file: 'home-hero-night-sky.jpg',
    alt: 'Abstract illustration of a golden star over a dark blue sky with a floating interface card',
    spec: { motif: 'heroStar', palette: 'indigo' },
  },
  homeWhy: {
    file: 'home-why-northstar.jpg',
    alt: 'Abstract network of connected nodes in amber and gold representing a coordinated team',
    spec: { motif: 'network', palette: 'amber' },
  },
  homeProcess: {
    file: 'home-development-process.jpg',
    alt: 'Abstract staircase of five milestones representing the stages of a project',
    spec: { motif: 'roadmap', palette: 'violet' },
  },
  aboutStory: {
    file: 'about-studio-workspace.jpg',
    alt: 'Abstract illustration of connected nodes representing the studio and its product teams',
    spec: { motif: 'network', palette: 'sky', variant: 1 },
  },
  teamAmara: {
    file: 'team-amara-okafor.jpg',
    alt: 'Abstract portrait illustration for Amara Okafor, studio founder',
    spec: { motif: 'portraits', palette: 'indigo', width: 800, height: 600 },
  },
  teamDaniel: {
    file: 'team-daniel-reyes.jpg',
    alt: 'Abstract portrait illustration for Daniel Reyes, engineering lead',
    spec: { motif: 'portraits', palette: 'teal', width: 800, height: 600 },
  },
  teamPriya: {
    file: 'team-priya-nair.jpg',
    alt: 'Abstract portrait illustration for Priya Nair, design lead',
    spec: { motif: 'portraits', palette: 'coral', width: 800, height: 600 },
  },
  teamLucas: {
    file: 'team-lucas-bernard.jpg',
    alt: 'Abstract portrait illustration for Lucas Bernard, delivery manager',
    spec: { motif: 'portraits', palette: 'amber', width: 800, height: 600 },
  },
  serviceWeb: {
    file: 'service-web-development.jpg',
    alt: 'Abstract website layout with a hero banner, content columns and a settings panel',
    spec: { motif: 'siteBuilder', palette: 'indigo' },
  },
  serviceSaas: {
    file: 'service-saas-product-development.jpg',
    alt: 'Abstract software dashboard with statistic cards, a line chart and bar chart',
    spec: { motif: 'dashboard', palette: 'violet' },
  },
  serviceUx: {
    file: 'service-ui-ux-design.jpg',
    alt: 'Three abstract mobile app screens showing different stages of an interface design',
    spec: { motif: 'phones', palette: 'coral' },
  },
  serviceCms: {
    file: 'service-cms-headless-solutions.jpg',
    alt: 'Abstract content editor showing a page layout beside a list of editable blocks',
    spec: { motif: 'siteBuilder', palette: 'teal', variant: 1 },
  },
  serviceApi: {
    file: 'service-api-backend-engineering.jpg',
    alt: 'Abstract network of connected services with lines of code underneath',
    spec: { motif: 'network', palette: 'sky' },
  },
  serviceConsulting: {
    file: 'service-technical-consulting.jpg',
    alt: 'Abstract staircase of milestones leading to a golden target',
    spec: { motif: 'roadmap', palette: 'slate' },
  },
  projectFintech: {
    file: 'project-fintech-dashboard-cover.jpg',
    alt: 'Abstract financial analytics dashboard with account cards, a trend line and bar chart',
    spec: { motif: 'dashboard', palette: 'indigo' },
  },
  projectFintechA: {
    file: 'project-fintech-dashboard-reports.jpg',
    alt: 'Abstract reporting view of a finance dashboard with a chart and summary cards',
    spec: { motif: 'dashboard', palette: 'violet', variant: 1 },
  },
  projectFintechB: {
    file: 'project-fintech-dashboard-health-score.jpg',
    alt: 'Abstract gauge and bar chart showing a financial health score over time',
    spec: { motif: 'gauge', palette: 'indigo' },
  },
  projectHealth: {
    file: 'project-healthcare-platform-cover.jpg',
    alt: 'Abstract appointment calendar with available time slots listed beside it',
    spec: { motif: 'calendar', palette: 'teal' },
  },
  projectHealthA: {
    file: 'project-healthcare-platform-schedule.jpg',
    alt: 'Abstract weekly schedule with highlighted days for a clinic booking tool',
    spec: { motif: 'calendar', palette: 'sky', variant: 1 },
  },
  projectHealthB: {
    file: 'project-healthcare-platform-mobile.jpg',
    alt: 'Abstract mobile screens for booking and reminders in a patient app',
    spec: { motif: 'phones', palette: 'teal' },
  },
  projectShop: {
    file: 'project-ecommerce-storefront-cover.jpg',
    alt: 'Abstract online store with a grid of product cards and a shopping cart button',
    spec: { motif: 'storefront', palette: 'coral' },
  },
  projectShopA: {
    file: 'project-ecommerce-storefront-catalogue.jpg',
    alt: 'Abstract product catalogue grid with prices and highlighted items',
    spec: { motif: 'storefront', palette: 'amber', variant: 1 },
  },
  projectShopB: {
    file: 'project-ecommerce-storefront-speed.jpg',
    alt: 'Abstract speed gauge and rising bars showing storefront performance',
    spec: { motif: 'gauge', palette: 'coral' },
  },
  projectRealEstate: {
    file: 'project-real-estate-listings-cover.jpg',
    alt: 'Abstract property listing cards with house shapes beside a map with location pins',
    spec: { motif: 'listings', palette: 'amber' },
  },
  projectRealEstateA: {
    file: 'project-real-estate-listings-search.jpg',
    alt: 'Abstract property search results with a map panel and pins',
    spec: { motif: 'listings', palette: 'emerald', variant: 1 },
  },
  projectRealEstateB: {
    file: 'project-real-estate-listings-data.jpg',
    alt: 'Abstract network of data sources feeding a property listing platform',
    spec: { motif: 'network', palette: 'amber', variant: 1 },
  },
  projectLogistics: {
    file: 'project-logistics-system-cover.jpg',
    alt: 'Abstract delivery route map with connected stops and a shipment status panel',
    spec: { motif: 'logistics', palette: 'sky' },
  },
  projectLogisticsA: {
    file: 'project-logistics-system-routes.jpg',
    alt: 'Abstract route planning view with stops linked by a golden path',
    spec: { motif: 'logistics', palette: 'slate', variant: 1 },
  },
  projectLogisticsB: {
    file: 'project-logistics-system-operations.jpg',
    alt: 'Abstract operations dashboard with shipment counts and weekly volume chart',
    spec: { motif: 'dashboard', palette: 'sky', variant: 1 },
  },
  projectCorporate: {
    file: 'project-corporate-website-cover.jpg',
    alt: 'Abstract corporate website with a hero banner and an editor side panel',
    spec: { motif: 'siteBuilder', palette: 'emerald' },
  },
  projectCorporateA: {
    file: 'project-corporate-website-pages.jpg',
    alt: 'Abstract page layout with a hero banner and three content columns',
    spec: { motif: 'siteBuilder', palette: 'slate', variant: 1 },
  },
  projectCorporateB: {
    file: 'project-corporate-website-architecture.jpg',
    alt: 'Abstract layered architecture of a content managed website',
    spec: { motif: 'stack', palette: 'emerald' },
  },
  postTechStack: {
    file: 'blog-choose-technology-stack.jpg',
    alt: 'Abstract layered technology stack in indigo, gold and white',
    spec: { motif: 'stack', palette: 'indigo' },
  },
  postHeadless: {
    file: 'blog-headless-vs-traditional-cms.jpg',
    alt: 'Abstract content editor with page blocks beside a settings panel',
    spec: { motif: 'siteBuilder', palette: 'teal' },
  },
  postPerformance: {
    file: 'blog-website-performance-conversion.jpg',
    alt: 'Abstract speed gauge with a rising bar chart',
    spec: { motif: 'gauge', palette: 'amber' },
  },
  postApis: {
    file: 'blog-scalable-apis.jpg',
    alt: 'Abstract network of connected services above lines of code',
    spec: { motif: 'network', palette: 'sky', variant: 1 },
  },
  postNextjs: {
    file: 'blog-nextjs-business-websites.jpg',
    alt: 'Abstract website page with a hero banner and content columns',
    spec: { motif: 'siteBuilder', palette: 'slate', variant: 1 },
  },
  postUx: {
    file: 'blog-ux-principles-saas-adoption.jpg',
    alt: 'Abstract mobile screens showing onboarding steps of a software product',
    spec: { motif: 'phones', palette: 'violet' },
  },
  postRedesign: {
    file: 'blog-plan-website-redesign.jpg',
    alt: 'Abstract before and after comparison of a cluttered and a tidy page layout',
    spec: { motif: 'redesign', palette: 'coral' },
  },
  postMvp: {
    file: 'blog-mvp-to-saas-roadmap.jpg',
    alt: 'Abstract staircase of milestones rising to a golden target',
    spec: { motif: 'roadmap', palette: 'emerald' },
  },
} satisfies Record<string, Entry>

export type ImageKey = keyof typeof CATALOGUE
