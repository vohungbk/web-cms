import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

const port = process.env.PORT ?? '3000'
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`

// The other supported browsers (PUB-F10-S09) run one small spec. The full suite runs on Chromium.
const CROSS_BROWSER_SPEC = /public-browsers\.e2e\.spec\.ts/

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One worker: specs share one database and the throwaway admin user.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      // Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome instead of the bundled Chromium.
      use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL },
    },
    { name: 'firefox', use: devices['Desktop Firefox'], testMatch: CROSS_BROWSER_SPEC },
    { name: 'safari', use: devices['Desktop Safari'], testMatch: CROSS_BROWSER_SPEC },
    { name: 'chrome-android', use: devices['Pixel 7'], testMatch: CROSS_BROWSER_SPEC },
    { name: 'safari-ios', use: devices['iPhone 15'], testMatch: CROSS_BROWSER_SPEC },
    // Edge needs the installed browser, so it runs on CI only.
    ...(process.env.CI
      ? [{ name: 'edge', use: devices['Desktop Edge'], testMatch: CROSS_BROWSER_SPEC }]
      : []),
  ],
  webServer: {
    command: `pnpm dev --port ${port}`,
    reuseExistingServer: !process.env.CI,
    url: baseURL,
    timeout: 120_000,
  },
})
