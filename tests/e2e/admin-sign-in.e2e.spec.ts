import { expect, test } from '@playwright/test'

import { ensureSignInScreen } from './helpers/admin-user'

const FAKE_PASSWORD = 'Secret-Test-123'

let removeTestUser: (() => Promise<void>) | undefined

test.beforeAll(async () => {
  removeTestUser = await ensureSignInScreen()
})

test.afterAll(async () => {
  await removeTestUser?.()
})

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/login')
})

test.describe('CMS-F01-S01-AC01: Email and Password fields', () => {
  test('should show an Email field and a Password field', async ({ page }) => {
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
  })

  test('should move focus from Email to Password with the Tab key', async ({ page }) => {
    await page.getByLabel('Email').focus()
    await page.keyboard.press('Tab')
    await expect(page.getByLabel('Password')).toBeFocused()
  })

  test.describe('on a mobile viewport', () => {
    test.use({ viewport: { width: 375, height: 812 } })

    test('should show both fields without horizontal scroll', async ({ page }) => {
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Password')).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    })
  })
})

test.describe('CMS-F01-S01-AC02: Password masking', () => {
  test('should mask the characters typed in the Password field', async ({ page }) => {
    const password = page.getByLabel('Password')
    await password.fill(FAKE_PASSWORD)
    await expect(password).toHaveAttribute('type', 'password')
    await expect(password).toHaveValue(FAKE_PASSWORD)
  })

  test('should keep the typed password only in a password-type input', async ({ page }) => {
    await page.getByLabel('Password').fill(FAKE_PASSWORD)
    const holders = await page.evaluate(
      (value) =>
        Array.from(document.querySelectorAll('input'))
          .filter((input) => input.value === value)
          .map((input) => input.type),
      FAKE_PASSWORD,
    )
    expect(holders).toEqual(['password'])
    await expect(page.getByText(FAKE_PASSWORD)).toHaveCount(0)
  })

  test('should not offer a control that reveals the password', async ({ page }) => {
    await expect(page.locator('form').getByRole('button', { name: /show|reveal/i })).toHaveCount(0)
  })

  test('should keep the Email field readable', async ({ page }) => {
    await expect(page.getByLabel('Email')).not.toHaveAttribute('type', 'password')
  })
})

test.describe('CMS-F01-S01-AC03: empty fields on load', () => {
  test('should show both fields empty when the screen loads', async ({ page }) => {
    await expect(page.getByLabel('Email')).toHaveValue('')
    await expect(page.getByLabel('Password')).toHaveValue('')
  })

  test('should empty both fields again after a reload', async ({ page }) => {
    await page.getByLabel('Email').fill('user@example.com')
    await page.getByLabel('Password').fill(FAKE_PASSWORD)
    await page.reload()
    await expect(page.getByLabel('Email')).toHaveValue('')
    await expect(page.getByLabel('Password')).toHaveValue('')
  })

  test('should show both fields empty in a new browser session', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto('/admin/login')
    await expect(page.getByLabel('Email')).toHaveValue('')
    await expect(page.getByLabel('Password')).toHaveValue('')
    await context.close()
  })
})
