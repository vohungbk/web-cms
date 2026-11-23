import type { Access } from 'payload'

// Closed for everyone, signed in or not. Use it for an operation no story has opened yet.
export const denyAll: Access = () => false
