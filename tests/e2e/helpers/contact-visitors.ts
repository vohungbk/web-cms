import { randomBytes } from 'node:crypto'
import { getPayload } from 'payload'

import config from '../../../src/payload.config'
import { hashClient } from '../../../src/lib/contact-rate-limit'
import { getEnv } from '../../../src/lib/env'

/**
 * Setup shared by the specs of the contact form. The tag marks the stored messages of one run (put
 * it in their email). Every visitor gets an address of their own, sent as the first value of
 * x-forwarded-for, so one test never uses up the limit of another. Give each spec its own base
 * (two numbers, for example "198.51") so specs never share a counter.
 */
export function createContactTestRun(addressBase: string) {
  const tag = `e2e${randomBytes(3).toString('hex')}`
  const run = randomBytes(2).readUInt16BE() % 200
  const addresses: string[] = []
  let nextHost = 1

  const newVisitor = () => {
    const address = `${addressBase}.${run}.${nextHost++}`
    addresses.push(address)
    return { 'x-forwarded-for': address }
  }

  // A visitor's name, email and message, each carrying the tag so the run can find its records.
  const valid = (name: string) => ({
    name: `${tag} ${name}`,
    email: `${tag}-${name}@example.com`,
    message: `${tag} message of ${name}, long enough to pass.`,
  })

  // How many messages of this run are stored.
  const storedCount = async () => {
    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({
      collection: 'contactSubmissions',
      where: { email: { like: tag } },
    })
    return totalDocs
  }

  // Removes the messages of this run and the counters of its visitors.
  const cleanup = async () => {
    const payload = await getPayload({ config })
    const secret = getEnv().PAYLOAD_SECRET
    await payload.delete({ collection: 'contactSubmissions', where: { email: { like: tag } } })
    await payload.delete({
      collection: 'contactRateLimits',
      where: { clientHash: { in: addresses.map((address) => hashClient(address, secret)) } },
    })
  }

  return { tag, newVisitor, valid, storedCount, cleanup }
}
