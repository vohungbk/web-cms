'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import { TOUCH_TARGET } from '@/lib/link-styles'
import { MENU_ITEMS, type MenuItem } from '@/lib/menu-items'

// The items live in src/lib/menu-items.ts so the server can filter them by section.
export { MENU_ITEMS }

const isCurrent = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)

// Menu toggle of the Figma header: 40 x 48 px, radius 8.
const ICON_BUTTON = 'inline-flex h-12 w-10 items-center justify-center rounded-control'

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d={path} />
    </svg>
  )
}

const HAMBURGER = 'M4 7h16M4 12h16M4 17h16'
const CLOSE = 'M6 6l12 12M18 6L6 18'

// Main menu of the header. From 1024 px the items sit in a row. Below that the hamburger opens a
// drawer from the right with a dimmed backdrop. It works by tap, click or keyboard and never
// needs hover (PUB-F10-S02-AC01, AC02). The drawer closes when a page opens, because the header
// stays mounted between pages. While the drawer is open, focus stays inside it: it moves to the
// close button, Tab wraps around, Escape closes it and focus returns to the hamburger
// (PUB-F10-S03-AC02, PUB-F10-S04-AC03).
export function MainMenu({ items = MENU_ITEMS }: { items?: MenuItem[] }) {
  const pathname = usePathname()
  const [openOn, setOpenOn] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const open = openOn === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // Closing plays the exit animation first. The drawer leaves the page when it ends.
  const close = () => setClosing(true)
  const finishClosing = () => {
    if (!closing) return
    setClosing(false)
    setOpenOn(null)
  }

  // Focus goes into the drawer when it opens and back to the hamburger when it has left the page.
  const wasOpen = useRef(false)
  useEffect(() => {
    if (open) closeRef.current?.focus()
    else if (wasOpen.current) toggleRef.current?.focus()
    wasOpen.current = open
  }, [open])

  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') return close()
    if (event.key !== 'Tab') return
    const items = panelRef.current?.querySelectorAll<HTMLElement>('a[href], button')
    if (!items?.length) return
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <nav aria-label="Main" className="ml-auto">
      <ul className="hidden desktop:flex desktop:items-center desktop:gap-2">
        {items.map(({ label, href, button }) => {
          const current = isCurrent(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`${TOUCH_TARGET} relative px-3 font-semibold transition-colors ${
                  button
                    ? 'rounded-control bg-primary-600 px-6 text-white hover:bg-primary-700'
                    : `after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-primary-600 after:transition-transform after:duration-200 ${
                        current
                          ? 'text-primary-600'
                          : 'after:scale-x-0 hover:text-primary-700 hover:after:scale-x-100'
                      }`
                }`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>

      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls="main-menu-drawer"
        aria-label="Open menu"
        onClick={() => setOpenOn(pathname)}
        className={`${ICON_BUTTON} desktop:hidden`}
      >
        <Icon path={HAMBURGER} />
      </button>

      {open && (
        <div
          id="main-menu-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          onKeyDown={keepFocusInside}
          className="fixed inset-0 z-50 desktop:hidden"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            data-testid="menu-backdrop"
            onClick={close}
            className={`absolute inset-0 bg-text-900/40 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`}
          />
          <div
            ref={panelRef}
            data-testid="menu-panel"
            onAnimationEnd={finishClosing}
            className={`absolute inset-y-0 right-0 flex w-[min(320px,85vw)] flex-col overflow-y-auto bg-white shadow-card ${
              closing ? 'animate-drawer-out' : 'animate-drawer-in'
            }`}
          >
            <div className="flex min-h-20 items-center justify-end border-b border-border-200 px-4">
              <button
                ref={closeRef}
                type="button"
                aria-label="Close menu"
                onClick={close}
                className={ICON_BUTTON}
              >
                <Icon path={CLOSE} />
              </button>
            </div>
            <ul className="flex flex-col px-2 py-2">
              {items.map(({ label, href, button }) => {
                const current = isCurrent(pathname, href)
                return (
                  <li key={href} className={button ? 'mt-4 px-2' : ''}>
                    <Link
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-12 items-center rounded-control px-3 text-lg font-semibold transition-colors ${
                        button
                          ? 'justify-center bg-primary-600 text-white hover:bg-primary-700'
                          : current
                            ? 'bg-primary-50 text-primary-600'
                            : 'hover:bg-surface-50'
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </nav>
  )
}
