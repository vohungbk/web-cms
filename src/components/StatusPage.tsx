import type { ReactNode } from 'react'

import { PAGE_H1, PAGE_LEAD } from '@/components/page-text'

// Primary button of the Figma Not found and Error frames (48 px high).
export const STATUS_PRIMARY_BUTTON =
  'inline-flex min-h-12 items-center rounded-control bg-primary-600 px-6 text-base leading-6 font-semibold text-white hover:bg-primary-700'

// Shared layout of the Figma Not found (PUB-F11-S01) and Error (S03) frames. The copy of both is the
// placeholder of the frames until the client supplies theirs. The gap is 24 px on Not found and
// 28 px on Error.
export function StatusPage({
  top,
  title,
  message,
  gap = 'gap-6',
  children,
}: {
  top: ReactNode
  title: string
  message: string
  gap?: 'gap-6' | 'gap-7'
  children: ReactNode
}) {
  return (
    <main
      className={`mx-auto flex min-h-[607px] w-full flex-col items-center justify-center px-4 py-16 text-center tablet:px-6 desktop:px-10 ${gap}`}
    >
      {top}
      <h1 className={`${PAGE_H1} tablet:max-w-[45rem] desktop:max-w-[42.5rem]`}>{title}</h1>
      <p className={`${PAGE_LEAD} tablet:max-w-[45rem] desktop:max-w-[35rem]`}>{message}</p>
      {children}
    </main>
  )
}
