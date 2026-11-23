import type { SanitizedConfig } from 'payload'
import { afterEach, describe, expect, it, vi } from 'vitest'

// Fake values: building the config does not connect to the database or to Vercel Blob.
async function buildConfig(blobToken: string): Promise<SanitizedConfig> {
  vi.resetModules()
  vi.stubEnv('APP_ENV', 'local')
  vi.stubEnv('DATABASE_URL', 'postgresql://user:fake@127.0.0.1:5432/web_cms_test')
  vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', blobToken ?? '')
  return await (
    await import('@/payload.config')
  ).default
}

const media = (config: SanitizedConfig) => config.collections.find((c) => c.slug === 'media')!

describe('media storage (CMS-F06-S02-AC05)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('should keep files out of local disk when a Vercel Blob token is set', async () => {
    const config = await buildConfig('vercel_blob_rw_fakestore_fakerandom')
    expect(media(config).upload).toMatchObject({ disableLocalStorage: true })
  })

  it('should keep files on local disk when no Vercel Blob token is set (empty value)', async () => {
    const config = await buildConfig('')
    expect(media(config).upload).not.toMatchObject({ disableLocalStorage: true })
  })
})
