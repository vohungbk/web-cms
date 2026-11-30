import '@fontsource-variable/inter'
import type { Metadata } from 'next'
import React from 'react'

import { PreviewBanner } from '@/components/PreviewBanner'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getEnv } from '@/lib/env'
import { isPreviewing } from '@/lib/preview'
import { buildMetadata, robotsMeta } from '@/lib/seo'

import './globals.css'

// Site-wide default title, description and social image come from Site Settings (CMS-F07-S08).
// A draft preview and every page outside production are never indexed (CMS-F10 R5, PUB-F09 R12).
export async function generateMetadata(): Promise<Metadata> {
  const metadata = await buildMetadata()
  const robots = robotsMeta(getEnv().APP_ENV, await isPreviewing())
  return robots ? { ...metadata, robots } : metadata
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
