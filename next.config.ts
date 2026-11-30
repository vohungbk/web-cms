import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Basic hardening headers for every route, admin included. No Content-Security-Policy on purpose:
// the Payload admin and Next.js inline scripts need a nonce setup that this ticket does not cover.
// HSTS is ignored by browsers on plain http, so local development is not affected.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
]

// With SERVER_URL set, Payload writes absolute image addresses on the site itself. The image
// optimizer only accepts hosts that are listed, so allow the site's own host for media files.
// Read here because next.config cannot load src/lib/env.ts; an invalid value is caught at startup.
function ownMediaPattern() {
  try {
    const { protocol, hostname, port } = new URL(process.env.SERVER_URL ?? '')
    return [
      {
        protocol: protocol === 'http:' ? ('http' as const) : ('https' as const),
        hostname,
        port,
        pathname: '/api/media/file/**',
      },
    ]
  } catch {
    return []
  }
}

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
    // AVIF first, WebP for browsers that cannot show AVIF (PUB-F12-S04-AC02).
    formats: ['image/avif', 'image/webp'],
    // Media stored in Vercel Blob has a public URL on this host (CMS-F06-S11).
    remotePatterns: [
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
      ...ownMediaPattern(),
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
