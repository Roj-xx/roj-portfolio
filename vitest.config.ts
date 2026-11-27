import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// tests/bundle needs a fresh dist/, so it only runs when named (npm run test:bundle).
const bundle = process.argv.some((a) => a.replaceAll('\\', '/').includes('tests/bundle'))

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}', ...(bundle ? ['tests/bundle/**/*.test.ts'] : [])],
    setupFiles: ['tests/setup.ts'],
  },
})
