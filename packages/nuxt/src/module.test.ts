import type { Component, Nuxt } from '@nuxt/schema'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadNuxt } from 'nuxt'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import paperpic from './module'

describe('the module', () => {
  let nuxt: Nuxt
  let rootDir: string

  beforeAll(async () => {
    rootDir = await mkdtemp(join(tmpdir(), 'paperpic-nuxt-'))
    nuxt = await loadNuxt({
      cwd: rootDir,
      overrides: {
        modules: [paperpic],
        telemetry: false,
      },
    })
  }, 60_000)

  afterAll(async () => {
    await nuxt?.close()
    await rm(rootDir, { recursive: true, force: true })
  })

  it('registers PaperPic from the build of @paperpic/vue', async () => {
    const components: Component[] = []
    await nuxt.callHook('components:extend', components)

    expect(components).toContainEqual(expect.objectContaining({
      pascalName: 'PaperPic',
      export: 'PaperPic',
      filePath: expect.stringMatching(/[/\\]vue[/\\]dist[/\\]index\.js$/),
    }))
  })

  it('adds the stylesheet of @paperpic/vue', () => {
    expect(nuxt.options.css).toContainEqual(expect.stringMatching(/[/\\]vue[/\\]dist[/\\]style\.css$/))
  })
})
