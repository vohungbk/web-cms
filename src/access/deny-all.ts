import type { Access } from 'payload'

// For an operation nobody may do through the API or the admin. The server still writes with the
// Local API, which skips access rules.
export const denyAll: Access = () => false
