import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

// The smoke test runs against a site that is already deployed (staging or production), so it
// starts no server and never touches the database directly. Set SMOKE_BASE_URL to the site.
const baseURL = process.env.SMOKE_BASE_URL ?? 'http://localhost:3000'

export default defineConfig({
  testDir: './tests/smoke',
  forbidOnly: !!process.env.CI,
  retries: 1,
  workers: 1,
  reporter: 'list',
  // A report or trace could hold the sign-in form values, so nothing is recorded.
  use: { baseURL, trace: 'off', screenshot: 'off', video: 'off' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
})
