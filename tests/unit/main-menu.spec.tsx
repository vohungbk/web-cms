import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MENU_ITEMS, MainMenu } from '@/components/MainMenu'

const usePathname = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ usePathname }))

const LABELS = ['Home', 'About', 'Services', 'Blog', 'Contact']
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
const drawer = () => screen.getByRole('dialog', { name: 'Menu' })

describe('main menu (PUB-F10-S02)', () => {
  beforeEach(() => usePathname.mockReturnValue('/'))

  it('should start with the drawer closed', () => {
    render(<MainMenu />)

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe(
      'false',
    )
  })

  it('should open the drawer when the visitor taps the hamburger (AC01)', () => {
    render(<MainMenu />)
    openMenu()

    expect(drawer()).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-expanded')).toBe(
      'true',
    )
  })

  it('should show the five items of the design and link each to its page (AC04)', () => {
    render(<MainMenu />)
    openMenu()
    const links = within(drawer()).getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual(LABELS)
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      MENU_ITEMS.map((item) => item.href),
    )
  })

  // The drawer plays its exit animation first and leaves the page when that animation ends.
  const finishExitAnimation = () => fireEvent.animationEnd(screen.getByTestId('menu-panel'))

  it('should close the drawer with the close button', () => {
    render(<MainMenu />)
    openMenu()
    fireEvent.click(within(drawer()).getByRole('button', { name: 'Close menu' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    finishExitAnimation()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should close the drawer when the backdrop is tapped', () => {
    render(<MainMenu />)
    openMenu()
    fireEvent.click(screen.getByTestId('menu-backdrop'))
    finishExitAnimation()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should keep the drawer open when the opening animation ends', () => {
    render(<MainMenu />)
    openMenu()
    finishExitAnimation()

    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('should close the drawer after a page opens', () => {
    const { rerender } = render(<MainMenu />)
    openMenu()

    usePathname.mockReturnValue('/blog')
    rerender(<MainMenu />)

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('should mark the current page, including a post under Blog', () => {
    usePathname.mockReturnValue('/blog/a-post')
    render(<MainMenu />)
    openMenu()
    const current = within(drawer())
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')

    expect(current.map((link) => link.textContent)).toEqual(['Blog'])
  })

  it('should keep the five items in the row for desktop without opening anything (AC02)', () => {
    render(<MainMenu />)

    const row = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link', {
      hidden: true,
    })
    expect(row.map((link) => link.textContent)).toEqual(LABELS)
  })
})

describe('main menu keyboard (PUB-F10-S03, PUB-F10-S04)', () => {
  beforeEach(() => usePathname.mockReturnValue('/'))

  const finishExitAnimation = () => fireEvent.animationEnd(screen.getByTestId('menu-panel'))

  it('should move focus to the close button when the drawer opens (AC02)', () => {
    render(<MainMenu />)
    openMenu()

    expect(document.activeElement).toBe(
      within(drawer()).getByRole('button', { name: 'Close menu' }),
    )
  })

  it('should close the drawer with Escape and return focus to the hamburger (AC02)', () => {
    render(<MainMenu />)
    openMenu()

    fireEvent.keyDown(drawer(), { key: 'Escape' })
    finishExitAnimation()

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }))
  })

  it('should wrap Tab from the last item to the close button (AC02, S04-AC03)', () => {
    render(<MainMenu />)
    openMenu()
    const links = within(drawer()).getAllByRole('link')
    links[links.length - 1].focus()

    fireEvent.keyDown(links[links.length - 1], { key: 'Tab' })

    expect(document.activeElement).toBe(
      within(drawer()).getByRole('button', { name: 'Close menu' }),
    )
  })

  it('should wrap Shift+Tab from the close button to the last item (AC02, S04-AC03)', () => {
    render(<MainMenu />)
    openMenu()
    const close = within(drawer()).getByRole('button', { name: 'Close menu' })

    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })

    const links = within(drawer()).getAllByRole('link')
    expect(document.activeElement).toBe(links[links.length - 1])
  })

  it('should let Tab move on normally from the middle of the drawer', () => {
    render(<MainMenu />)
    openMenu()
    const [home] = within(drawer()).getAllByRole('link')
    home.focus()

    const notPrevented = fireEvent.keyDown(home, { key: 'Tab' })

    expect(notPrevented).toBe(true)
  })
})
