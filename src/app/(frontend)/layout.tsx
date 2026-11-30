import '@fontsource-variable/inter'
import type { Metadata } from 'next'
import React from 'react'

import { PreviewBanner } from '@/components/PreviewBanner'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { isPreviewing } from '@/lib/preview'
import { buildMetadata } from '@/lib/seo'

import './globals.css'

// Site-wide default title, description and social image come from Site Settings (CMS-F07-S08).
// A draft preview is never indexed (CMS-F10 R5).
export async function generateMetadata(): Promise<Metadata> {
  const metadata = await buildMetadata()
  return (await isPreviewing())
    ? { ...metadata, robots: { index: false, follow: false } }
    : metadata
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-text-900 antialiased">
        <PreviewBanner />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
