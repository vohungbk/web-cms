import { describe, expect, it } from 'vitest'

import { describeRequestError } from '@/lib/request-error'

const request = { path: '/blog/a-post', method: 'GET' }
const context = { routePath: '/(frontend)/blog/[slug]', routeType: 'render' }

describe('server error log line (PUB-F11-S05)', () => {
  it('should name the error, the route and the request (AC01)', () => {
    const line = describeRequestError(new TypeError('x'), request, context)

    expect(line).toBe(
      '[server-error] error=TypeError method=GET path=/blog/a-post route=/(frontend)/blog/[slug] type=render',
    )
  })

  it('should add the error code and the digest when the error has them (AC01)', () => {
    const error = Object.assign(new Error('x'), { code: 'ECONNREFUSED', digest: '1234567' })

    const line = describeRequestError(error, request, context)

    expect(line).toContain('code=ECONNREFUSED')
    expect(line).toContain('digest=1234567')
  })

  it.each([
    [
      'the message and connection string of the error',
      new Error('postgresql://u:s3cret@db/app'),
      request,
      's3cret',
    ],
    [
      'the query string of the address',
      new Error('x'),
      { path: '/contact?email=a@b.com', method: 'GET' },
      'a@b.com',
    ],
    ['a value that is not an error', 'token=abc123', request, 'abc123'],
  ])('should not log %s (AC02)', (_label, error, info, secret) => {
    expect(describeRequestError(error, info, context)).not.toContain(secret)
  })
})
