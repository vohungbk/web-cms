import type { PayloadEmailAdapter } from 'payload'

import type { Env } from './env'

// Without an email adapter, Payload writes every message to the server log. A password reset
// message holds a secret link, so outside local development nothing is written and nothing is
// sent until a real adapter is set up.
export const disabledEmailAdapter: PayloadEmailAdapter = ({ payload }) => ({
  name: 'disabled',
  defaultFromAddress: 'noreply@example.invalid',
  defaultFromName: 'Web CMS',
  sendEmail: async () => {
    payload.logger.warn('Email is not set up, so the message was not sent.')
  },
})

/** Local keeps Payload's default (messages go to the console); other environments stay silent. */
export const emailFor = (appEnv: Env['APP_ENV']) =>
  appEnv === 'local' ? undefined : disabledEmailAdapter
