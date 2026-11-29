import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  // Every page has its own URL; start each test back on the level list.
  window.history.replaceState(null, '', '/')
})
