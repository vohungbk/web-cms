import { expect, test } from '@playwright/test'

// PUB-F09-S09. The E2E server is not production, so this checks the non-production rules. The
// production rules are in tests/unit/robots.spec.ts.
test('should serve robots.txt that disallows all crawling and mark pages noindex outside production (AC01, AC04)', async ({
  request,
  page,
}) => {
  const response = await request.get('/robots.txt')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/plain')
  const text = await response.text()
  expect(text).toContain('User-Agent: *')
  expect(text).toContain('Disallow: /')
  expect(text).not.toContain('Allow: /')

  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})
