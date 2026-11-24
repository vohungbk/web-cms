import { expect, test, type Page } from '@playwright/test'

// PUB-F10-S03 (navigate by keyboard) and PUB-F10-S04 (visible focus). The contact form does not
// exist yet (PUB-F06), so its keyboard test (S03-AC03) belongs to that feature.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea'

const visibleFocusable = (page: Page) =>
  page
    .locator(FOCUSABLE)
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => (node as HTMLElement).offsetParent !== null)
        .map((node) => node.getAttribute('href') ?? node.getAttribute('aria-label') ?? ''),
    )

const focusedKey = (page: Page) =>
  page.evaluate(
    () =>
      document.activeElement?.getAttribute('href') ??
      document.activeElement?.getAttribute('aria-label') ??
      '',
  )

const ringOfFocused = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element)
    return {
      width: style.outlineWidth,
      offset: style.outlineOffset,
      style: style.outlineStyle,
      color: style.outlineColor,
    }
  })

for (const width of [375, 1280]) {
  test.describe(`keyboard at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('should reach every interactive element by Tab in page order (S03-AC01)', async ({
      page,
    }) => {
      await page.goto('/')
      const expected = await visibleFocusable(page)
      expect(expected.length).toBeGreaterThan(0)

      const reached: string[] = []
      for (let i = 0; i < expected.length; i++) {
        await page.keyboard.press('Tab')
        reached.push(await focusedKey(page))
      }

      expect(reached).toEqual(expected)
    })

    test('should show a 2 px primary ring with a 2 px offset on every focused element (S04-AC01, AC02, AC03)', async ({
      page,
    }) => {
      await page.goto('/')
      const count = (await visibleFocusable(page)).length

      for (let i = 0; i < count; i++) {
        await page.keyboard.press('Tab')
        expect(await ringOfFocused(page)).toEqual({
          width: '2px',
          offset: '2px',
          style: 'solid',
          color: 'rgb(31, 79, 216)',
        })
        await expect(page.locator(':focus')).toBeInViewport()
      }
    })
  })
}

test.describe('navigation by keyboard on desktop (S03-AC02)', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('should open a menu item with Enter', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Blog' }).focus()
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(/\/blog$/)
  })
})

test.describe('menu drawer by keyboard (S03-AC02, S04-AC03)', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('should keep focus inside the drawer and give it back on Escape', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByRole('button', { name: 'Open menu' })
    await toggle.focus()

    await page.keyboard.press('Enter')
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused()

    // Close, Home, About, Services, Blog, Contact, then back to Close.
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab')
    await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await expect(drawer.getByRole('link', { name: 'Contact' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(toggle).toBeFocused()
  })

  test('should open a drawer item with Enter', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).focus()
    await page.keyboard.press('Enter')

    // Close, Home, About, Services, Blog.
    for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Blog' })).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(/\/blog$/)
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})
