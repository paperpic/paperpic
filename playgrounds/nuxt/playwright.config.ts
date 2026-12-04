import process from 'node:process'
import { defineConfig, devices } from '@playwright/test'

const DEV_PORT = 5182
const PREVIEW_PORT = 5183
/** One address for the servers and the browsers, as in the vanilla playground, whose config says why. */
const HOST = '127.0.0.1'

/**
 * Smoke tests of `@paperpic/nuxt` in real browsers, against the built packages, as a consumer gets them. Each browser
 * runs the app twice: from the development server, and from a production build, because Vite handles the worker
 * differently in each, and Nuxt renders the page on the server in both.
 */
const servers = [
  { name: 'dev', port: DEV_PORT },
  { name: 'build', port: PREVIEW_PORT },
]

const browsers = [
  { name: 'chromium', use: devices['Desktop Chrome'] },
  { name: 'firefox', use: devices['Desktop Firefox'] },
  { name: 'webkit', use: devices['Desktop Safari'] },
]

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI
    ? 1
    : 0,
  reporter: process.env.CI
    ? [
        ['list'],
        [
          'html',
          { open: 'never' },
        ],
      ]
    : 'list',
  use: {
    trace: 'retain-on-failure',
  },
  projects: servers.flatMap(server => browsers.map(browser => ({
    name: `${browser.name}-${server.name}`,
    use: { ...browser.use, baseURL: `http://${HOST}:${server.port}` },
  }))),
  webServer: [
    {
      command: `nuxt dev --host ${HOST} --port ${DEV_PORT}`,
      url: `http://${HOST}:${DEV_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'nuxt build && node .output/server/index.mjs',
      env: {
        HOST,
        PORT: String(PREVIEW_PORT),
      },
      url: `http://${HOST}:${PREVIEW_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
})
