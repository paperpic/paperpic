import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // A Nuxt module runs in Node.js, while Nuxt builds the app
    environment: 'node',
  },
})
