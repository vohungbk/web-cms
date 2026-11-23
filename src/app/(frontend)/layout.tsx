import '@fontsource-variable/inter'
import type { Metadata } from 'next'
import React from 'react'

import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { buildMetadata } from '@/lib/seo'

import './globals.css'

// Site-wide default title, description and social image come from Site Settings (CMS-F07-S08).
export const generateMetadata = (): Promise<Metadata> => buildMetadata()

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-text-900 antialiased">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
