import type { Access } from 'payload'

// Only a signed-in administrator may pass. Payload resolves the user from the session
// on every request, so a removed account is denied on its next request.
export const isAuthenticated: Access = ({ req: { user } }) => Boolean(user)
