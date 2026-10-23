import { expect, test } from '@playwright/test'

test.describe('app skeleton', () => {
  test('should load the home page', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Web CMS' })).toBeVisible()
  })

  test('should load the admin sign-in page at the admin path', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin(\/login|\/create-first-user)?$/)
    await expect(page.locator('input[name="email"]')).toBeVisible()
  })

  test('should show the not found page for an unknown route', async ({ page }) => {
    const response = await page.goto('/this-route-does-not-exist')
    expect(response?.status()).toBe(404)
  })
})
