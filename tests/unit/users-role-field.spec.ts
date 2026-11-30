import type { SelectField } from 'payload'
import { describe, expect, it } from 'vitest'

import { Users } from '@/collections/Users'
import { DEFAULT_USER_ROLE, USER_ROLES } from '@/lib/roles'

const roleField = Users.fields.find(
  (field): field is SelectField => 'name' in field && field.name === 'role',
)

describe('users collection role field (CMS-F12-S01-AC01)', () => {
  it('should have a required select field named role', () => {
    expect(roleField?.type).toBe('select')
    expect(roleField?.required).toBe(true)
  })

  it('should offer the Administrator and Editor roles only', () => {
    expect(roleField?.options).toEqual([
      { label: 'Administrator', value: 'administrator' },
      { label: 'Editor', value: 'editor' },
    ])
  })

  it('should default a new user to the Administrator role', () => {
    expect(DEFAULT_USER_ROLE).toBe('administrator')
    expect(roleField?.defaultValue).toBe(DEFAULT_USER_ROLE)
  })

  it('should keep every offered role in the shared role list', () => {
    expect(USER_ROLES.map((role) => role.value)).toEqual(['administrator', 'editor'])
  })

  it('should show the email and the role in the Users list', () => {
    expect(Users.admin?.defaultColumns).toEqual(['email', 'role'])
  })
})
