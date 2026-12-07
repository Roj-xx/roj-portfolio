import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1, // the WebGL projects (core, flight, touch) contend for the CPU renderer under parallel runs
  projects: [
    // Headless WebGL is CPU-rendered (SwiftShader): a live Core on every page starves the timing-sensitive
    // tests. Only core.spec runs with WebGL; the rest get the silhouette fallback.
    {
      name: 'chromium',
      testIgnore: /(core|contrast).spec|flight.*.spec/,
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--disable-webgl'] } },
    },
    { name: 'core', testMatch: /(core|contrast).spec/, use: { ...devices['Desktop Chrome'] } },
    { name: 'flight', testMatch: /flight.*.spec/, use: { ...devices['Desktop Chrome'], reducedMotion: 'no-preference' } },
    // A touch phone (coarse pointer, no backdrop blur): the portrait readability specs.
    { name: 'touch', testMatch: /flight-readability.spec/, use: { ...devices['Pixel 7'], reducedMotion: 'no-preference' } },
  ],
  use: { baseURL: 'http://localhost:3333' },
  webServer: {
    command: 'npm run dev',
    port: 3333,
    reuseExistingServer: true,
  },
})
