import { defineConfig } from 'tsdown'
import { copyDocs } from '../../scripts/copy-docs.ts'

export default defineConfig({
  entry: ['src/module.ts'],
  format: 'esm',
  // A Nuxt module runs in Node.js, while Nuxt builds the app
  platform: 'node',
  target: 'node20',
  dts: true,
  clean: true,
  hooks: {
    'build:done': ({ options }) => copyDocs(options.outDir),
  },
  publint: { level: 'error' },
  attw: {
    profile: 'esm-only',
    level: 'error',
  },
})
