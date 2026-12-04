import type { NuxtModule } from '@nuxt/schema'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { addComponent, defineNuxtModule } from '@nuxt/kit'

// With strict installs, apps cannot reach the types of @paperpic/vue, so every one of them is here
export type * from '@paperpic/vue'

/** The options of the module, under `paperpic` in `nuxt.config.ts`. It has none yet. */
export type ModuleOptions = Record<string, never>

/** The part of the `exports` of `@paperpic/vue` that names the files an app loads. */
interface VueExports {
  '.': { import: string }
  './style.css': string
}

/**
 * Finds the component and the stylesheet of `@paperpic/vue` from this package, where its `exports` point. With strict
 * installs, an app that only installs `@paperpic/nuxt` cannot import `@paperpic/vue` itself, so Nuxt gets their paths.
 * Its `package.json` is read because it is the one file that exists before a build.
 */
function vueFiles(): { component: string, stylesheet: string } {
  const manifest = createRequire(import.meta.url).resolve('@paperpic/vue/package.json')
  const { exports } = JSON.parse(readFileSync(manifest, 'utf8')) as { exports: VueExports }
  return {
    component: join(dirname(manifest), exports['.'].import),
    stylesheet: join(dirname(manifest), exports['./style.css']),
  }
}

/**
 * The Nuxt module of PaperPic. It registers the `PaperPic` component of `@paperpic/vue`, so templates use it without
 * an import, and adds its stylesheet to the app.
 *
 * @example
 * ```ts
 * export default defineNuxtConfig({
 *   modules: ['@paperpic/nuxt'],
 * })
 * ```
 */
const paperpic: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@paperpic/nuxt',
    configKey: 'paperpic',
    compatibility: { nuxt: '>=4.0.0' },
  },
  setup(_options, nuxt) {
    const { component, stylesheet } = vueFiles()
    addComponent({
      name: 'PaperPic',
      export: 'PaperPic',
      filePath: component,
    })
    nuxt.options.css.push(stylesheet)
  },
})

export default paperpic
