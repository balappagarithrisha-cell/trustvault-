import { defineConfig } from 'vitest/config'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/security/**/*.test.ts'],
    setupFiles: ['tests/security/setup.ts'],
    testTimeout: 30000,
  },
})