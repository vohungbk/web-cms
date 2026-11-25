import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { hashClient } from '../../src/lib/contact-rate-limit'
import { getEnv } from '../../src/lib/env'

// CMS-F09-S04 (Validate submission on server), S05 (Reject spam), S09 (Provider secrets stay
// server-side) and S11 (Reject oversized message). The delivery paths belong to CMS-F09-S06 and
// S07, so a message that passes every check gets either 200 or the generic 500 here. Each test uses
// its own visitor address (the first value of x-forwarded-for), and the spec removes their counters.
const run = randomBytes(2).readUInt16BE() % 200
const addresses: string[] = []
let nextHost = 1

const newVisitor = () => {
  const address = `198.51.${run}.${nextHost++}`
  addresses.push(address)
  return { 'x-forwarded-for': address }
}

const valid = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}
const PASSED_CHECKS = [200, 500]

test.afterAll(async () => {
  const payload = await getPayload({ config })
  const secret = getEnv().PAYLOAD_SECRET
  await payload.delete({
    collection: 'contactRateLimits',
    where: { clientHash: { in: addresses.map((address) => hashClient(address, secret)) } },
  })
})

test.describe('visitor', () => {
  test('should reject invalid name, email and message with a message for each (S04 AC01, AC02)', async ({
    request,
  }) => {
    const response = await request.post('/api/contact', {
      headers: newVisitor(),
      data: { name: '', email: 'user@', message: 'short' },
    })

    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.ok).toBe(false)
    expect(Object.keys(body.errors).sort()).toEqual(['email', 'message', 'name'])
  })

  test('should reject a body that is not JSON (S04 AC02)', async ({ request }) => {
    const response = await request.post('/api/contact', {
      headers: { ...newVisitor(), 'content-type': 'application/json' },
      data: 'not json{',
    })

    expect(response.status()).toBe(400)
  })

  test('should accept the limits of S04 AC03 and reject one character more', async ({
    request,
  }) => {
    const headers = newVisitor()
    const atLimit = await request.post('/api/contact', {
      headers,
      data: { name: 'a'.repeat(100), email: valid.email, message: 'a'.repeat(2000) },
    })
    const overName = await request.post('/api/contact', {
      headers,
      data: { ...valid, name: 'a'.repeat(101) },
    })
    const overMessage = await request.post('/api/contact', {
      headers,
      data: { ...valid, message: 'a'.repeat(2001) },
    })

    expect(PASSED_CHECKS).toContain(atLimit.status())
    expect(overName.status()).toBe(400)
    expect((await overName.json()).errors).toHaveProperty('name')
    expect(overMessage.status()).toBe(400)
    expect((await overMessage.json()).errors).toHaveProperty('message')
  })

  test('should reject a very large message by its maximum length (S11 AC01)', async ({
    request,
  }) => {
    const response = await request.post('/api/contact', {
      headers: newVisitor(),
      data: { ...valid, message: 'a'.repeat(10_000) },
    })

    expect(response.status()).toBe(400)
    expect((await response.json()).errors).toHaveProperty('message')
  })

  test('should reject a body that is far too large before reading it as a message (S11 AC01)', async ({
    request,
  }) => {
    const response = await request.post('/api/contact', {
      headers: newVisitor(),
      data: { ...valid, message: 'a'.repeat(100_000) },
    })

    expect(response.status()).toBe(413)
  })

  test('should reject a filled honeypot without saying why (S05 AC01)', async ({ request }) => {
    const response = await request.post('/api/contact', {
      headers: newVisitor(),
      data: { ...valid, website: 'https://spam.example' },
    })

    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body).toEqual({
      ok: false,
      error: 'Sorry, we could not send your message. Please try again.',
    })
  })

  test('should refuse the 6th submission of an hour with a polite message (S05 AC02)', async ({
    request,
  }) => {
    const headers = newVisitor()
    for (let i = 0; i < 5; i++) {
      const response = await request.post('/api/contact', { headers, data: valid })
      expect(PASSED_CHECKS).toContain(response.status())
    }

    const sixth = await request.post('/api/contact', { headers, data: valid })

    expect(sixth.status()).toBe(429)
    expect((await sixth.json()).error).toContain('try again later')
  })

  test('should refuse repeated identical submissions once the limit applies (S05 AC03)', async ({
    request,
  }) => {
    const headers = newVisitor()
    const statuses: number[] = []
    for (let i = 0; i < 7; i++) {
      statuses.push((await request.post('/api/contact', { headers, data: valid })).status())
    }

    expect(statuses.slice(0, 5).every((status) => PASSED_CHECKS.includes(status))).toBe(true)
    expect(statuses.slice(5)).toEqual([429, 429])
  })

  test('should not count a rejected submission against the limit (S05 AC04, S11 AC03)', async ({
    request,
  }) => {
    const headers = newVisitor()
    for (let i = 0; i < 3; i++) {
      await request.post('/api/contact', { headers, data: { ...valid, website: 'x' } })
      await request.post('/api/contact', { headers, data: { ...valid, message: 'a'.repeat(2001) } })
    }

    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({
      collection: 'contactRateLimits',
      where: {
        clientHash: { equals: hashClient(headers['x-forwarded-for'], getEnv().PAYLOAD_SECRET) },
      },
    })

    expect(totalDocs).toBe(0)
  })

  test('should answer a failed delivery with the generic error and no detail (S09 AC02, AC03)', async ({
    request,
  }) => {
    const response = await request.post('/api/contact', { headers: newVisitor(), data: valid })

    // No delivery path exists yet, so an accepted message ends here with the generic answer.
    if (response.status() === 200) return
    expect(response.status()).toBe(500)
    expect(await response.text()).toBe(
      JSON.stringify({
        ok: false,
        error: 'Sorry, we could not send your message. Please try again.',
      }),
    )
  })

  test('should not let anyone read or write the rate limit records through the API (S09 AC01)', async ({
    request,
  }) => {
    const read = await request.get('/api/contactRateLimits')
    const write = await request.post('/api/contactRateLimits', { data: { clientHash: 'x' } })

    expect([401, 403]).toContain(read.status())
    expect([401, 403]).toContain(write.status())
  })
})
