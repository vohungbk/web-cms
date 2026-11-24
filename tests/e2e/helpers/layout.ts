import type { Page } from '@playwright/test'

// Pixels the page is wider than the window. Zero or less means no sideways scroll.
export const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
