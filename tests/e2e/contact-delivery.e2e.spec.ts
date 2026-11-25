import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { getEnv } from '../../src/lib/env'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createContactTestRun } from './helpers/contact-visitors'

// CMS-F09-S07 (Store submission). Handling of a failed delivery is covered in the unit specs (S08), and sending the email to
// Resend and a failing storage need a fake provider or database, so the unit specs cover them.
// This spec checks what the running site does with an accepted message. Records carry the tag in
// their email, and the spec removes them and the counters of its visitors.
const { tag, newVisitor, cleanup } = createContactTestRun('192.0')
let admin: TestAdmin

const message = (name: string) => ({
  name: `${tag} ${name}`,
  email: `${tag}-${name}@example.com`,
  message: `${tag} message of ${name}, long enough to pass.`,
})

// With only the email mode nothing is stored, so those specs do not apply.
const storesMessages = getEnv().CONTACT_DELIVERY_MODE !== 'email'

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  await cleanup()
  await admin?.remove()
})

test.describe('stored submissions', () => {
  test.skip(!storesMessages, 'The email mode does not store messages.')

  test('should save an accepted message with only a name, an email, a message and a time (S07 AC01, AC02, AC03)', async ({
    request,
  }) => {
    const data = message('saved')

    const response = await request.post('/api/contact', { headers: newVisitor(), data })

    expect(response.status()).toBe(200)
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'contactSubmissions',
      where: { email: { equals: data.email } },
    })
    expect(docs).toHaveLength(1)
    expect(Object.keys(docs[0]).sort()).toEqual(['createdAt', 'email', 'id', 'message', 'name'])
    expect(docs[0]).toMatchObject(data)
    expect(Date.now() - new Date(docs[0].createdAt).getTime()).toBeLessThan(60_000)
  })

  test('should save nothing for a message that is refused (S07 AC01)', async ({ request }) => {
    const data = { ...message('refused'), message: 'short' }

    const response = await request.post('/api/contact', { headers: newVisitor(), data })

    expect(response.status()).toBe(400)
    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({
      collection: 'contactSubmissions',
      where: { email: { equals: data.email } },
    })
    expect(totalDocs).toBe(0)
  })

  test('should show a stored submission to a signed-in administrator (S07 AC04)', async ({
    request,
  }) => {
    const data = message('listed')
    await request.post('/api/contact', { headers: newVisitor(), data })
    const login = await request.post('/api/users/login', {
      data: { email: admin.email, password: admin.password },
    })
    expect(login).toBeOK()

    const list = await request.get(
      `/api/contactSubmissions?where[email][equals]=${encodeURIComponent(data.email)}`,
    )

    expect(list).toBeOK()
    const body = await list.json()
    expect(body.docs.map((doc: { email: string }) => doc.email)).toEqual([data.email])
  })

  test('should not let a visitor read or change submissions through the API (S07, R4)', async ({
    request,
  }) => {
    const read = await request.get('/api/contactSubmissions')
    const write = await request.post('/api/contactSubmissions', { data: message('direct') })

    expect([401, 403]).toContain(read.status())
    expect([401, 403]).toContain(write.status())
  })
})
