import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

import { parseEnv } from '@/lib/env'

const root = process.cwd()
const SECRET = 'a-very-secret-value-that-is-long-enough-123'
const valid = {
  APP_ENV: 'local',
  DATABASE_URL: 'postgresql://user:pw@localhost:5432/cms',
  PAYLOAD_SECRET: SECRET,
}

describe('contact delivery mode (CMS-F09-S10-AC01, AC03)', () => {
  it.each(['email', 'stored', 'both'])('should accept the mode %s', (mode) => {
    expect(parseEnv({ ...valid, CONTACT_DELIVERY_MODE: mode }).CONTACT_DELIVERY_MODE).toBe(mode)
  })

  it('should use both when the mode is not set', () => {
    expect(parseEnv(valid).CONTACT_DELIVERY_MODE).toBe('both')
  })

  it('should use both when the mode is empty, as in a copy of .env.example', () => {
    expect(parseEnv({ ...valid, CONTACT_DELIVERY_MODE: '' }).CONTACT_DELIVERY_MODE).toBe('both')
  })

  it('should name the variable and the choices when the mode is unknown', () => {
    expect(() => parseEnv({ ...valid, CONTACT_DELIVERY_MODE: 'sms' })).toThrow(
      /CONTACT_DELIVERY_MODE must be one of: email, stored, both/,
    )
  })

  it('should not show the value of an invalid mode', () => {
    expect(() => parseEnv({ ...valid, CONTACT_DELIVERY_MODE: 'sms-secret-value' })).not.toThrow(
      /sms-secret-value/,
    )
  })
})

describe('contact email settings (CMS-F09-S09)', () => {
  it('should accept the settings when they are not set', () => {
    const env = parseEnv(valid)

    expect(env.RESEND_API_KEY).toBeUndefined()
    expect(env.CONTACT_TO_EMAIL).toBeUndefined()
  })

  it('should accept a recipient that is an email address', () => {
    expect(parseEnv({ ...valid, CONTACT_TO_EMAIL: 'owner@example.com' }).CONTACT_TO_EMAIL).toBe(
      'owner@example.com',
    )
  })

  it('should accept a sender that is an email address and refuse one that is not', () => {
    expect(parseEnv({ ...valid, CONTACT_FROM_EMAIL: 'site@example.com' }).CONTACT_FROM_EMAIL).toBe(
      'site@example.com',
    )
    expect(() => parseEnv({ ...valid, CONTACT_FROM_EMAIL: 'nope' })).toThrow(
      /CONTACT_FROM_EMAIL must be an email address/,
    )
  })

  it('should name the variable and not its value when the recipient is not an email address', () => {
    expect(() => parseEnv({ ...valid, CONTACT_TO_EMAIL: 'not-an-address' })).toThrow(
      /CONTACT_TO_EMAIL must be an email address/,
    )
    expect(() => parseEnv({ ...valid, CONTACT_TO_EMAIL: 'not-an-address' })).not.toThrow(
      /not-an-address/,
    )
  })
})

// Every file of src, as a path from the repo and its text.
const sources = (dir = join(root, 'src')): Array<{ path: string; text: string }> =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return /\.(ts|tsx|js)$/.test(entry.name)
      ? [{ path: relative(root, path), text: readFileSync(path, 'utf8') }]
      : []
  })

describe('provider secrets stay on the server (CMS-F09-S09-AC01, AC02, AC03)', () => {
  const NAMES = ['RESEND_API_KEY', 'CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL']
  const SERVER_ONLY = [
    '@/lib/env',
    '@/payload.config',
    '@/lib/contact-delivery',
    '@/lib/contact-rate-limit',
    '@/lib/contact-submission',
  ]

  it('should read the provider settings only in the environment module and the delivery module', () => {
    const users = sources()
      .filter(({ text }) => NAMES.some((name) => text.includes(name)))
      .map(({ path }) => path)

    expect(users.sort()).toEqual(['src/lib/contact-delivery.ts', 'src/lib/env.ts'])
  })

  it('should never give a provider setting a public prefix', () => {
    const example = readFileSync(join(root, '.env.example'), 'utf8')
    const all = [example, ...sources().map(({ text }) => text)].join('\n')

    for (const name of NAMES) expect(all).not.toContain(`NEXT_PUBLIC_${name}`)
  })

  it('should keep the settings empty in the example file', () => {
    const example = readFileSync(join(root, '.env.example'), 'utf8')

    for (const name of [...NAMES, 'CONTACT_DELIVERY_MODE']) {
      expect(example).toMatch(new RegExp(`^${name}=$`, 'm'))
    }
  })

  it('should not import a server-only module in a client component', () => {
    const offenders = sources()
      .filter(({ text }) => /^\s*['"]use client['"]/m.test(text.split('\n').slice(0, 5).join('\n')))
      .filter(({ text }) => SERVER_ONLY.some((module) => text.includes(`from '${module}'`)))
      .map(({ path }) => path)

    expect(offenders).toEqual([])
  })
})
