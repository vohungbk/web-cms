import { cleanup } from '@testing-library/react'
import 'dotenv/config'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})
