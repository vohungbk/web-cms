'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { TOUCH_TARGET } from '@/lib/link-styles'

// Items of the Figma Site header. About, Services and Contact have no page yet and open the not
// found page until their features are built. It moves to the CMS when a navigation feature exists.
export const MENU_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact', button: true },
]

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
// stays mounted between pages.
export function MainMenu() {
  const pathname = usePathname()
  const [openOn, setOpenOn] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const open = openOn === pathname
  // Closing plays the exit animation first. The drawer leaves the page when it ends.
  const close = () => setClosing(true)
  const finishClosing = () => {
    if (!closing) return
    setClosing(false)
    setOpenOn(null)
  }

  return (
    <nav aria-label="Main" className="ml-auto">
      <ul className="hidden desktop:flex desktop:items-center desktop:gap-2">
        {MENU_ITEMS.map(({ label, href, button }) => {
          const current = isCurrent(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`${TOUCH_TARGET} px-3 font-semibold ${
                  button
                    ? 'rounded-control bg-primary-600 px-6 text-white hover:bg-primary-700'
                    : current
                      ? 'text-primary-600'
                      : 'hover:text-primary-700'
                }`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>

      <button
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
            data-testid="menu-panel"
            onAnimationEnd={finishClosing}
            className={`absolute inset-y-0 right-0 flex w-[min(320px,85vw)] flex-col bg-white shadow-card ${
              closing ? 'animate-drawer-out' : 'animate-drawer-in'
            }`}
          >
            <div className="flex min-h-20 items-center justify-end border-b border-border-200 px-4">
              <button type="button" aria-label="Close menu" onClick={close} className={ICON_BUTTON}>
                <Icon path={CLOSE} />
              </button>
            </div>
            <ul className="flex flex-col px-2 py-2">
              {MENU_ITEMS.map(({ label, href, button }) => {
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
