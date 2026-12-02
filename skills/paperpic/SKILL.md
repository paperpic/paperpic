---
name: paperpic
description: Add PaperPic to an app, an open-source document scanner and image viewer that straightens, crops and cleans up photos of documents in the browser, and lets reviewers read them with zoom. Use when code imports @paperpic/core, @paperpic/vue or @paperpic/react, or when the user wants to show, crop, straighten or clean up photos of documents, receipts or ID cards.
---

# PaperPic

PaperPic shows an image of a document and lets the user crop, straighten, rotate, flip, adjust and clean it up. Your code gets the result as a `Blob`. The API is the same in every package: the Vue and React components take the options as props with the same names.

## Set it up

1. **Install the package of the framework.** It brings the core with it, and exports every type.

   | Framework        | Package           | Requires          |
   | ---------------- | ----------------- | ----------------- |
   | Plain JavaScript | `@paperpic/core`  | Nothing           |
   | Vue              | `@paperpic/vue`   | Vue 3.5 or newer  |
   | React            | `@paperpic/react` | React 19 or newer |

   PaperPic runs in the browsers of Baseline Widely Available.

2. **Import the stylesheet once**, from the same package: `@paperpic/core/style.css`, `@paperpic/vue/style.css` or `@paperpic/react/style.css`. Without it, the console warns `PaperPic: the stylesheet is missing`.
3. **Give the container a height.** The viewer fills its container, and otherwise stays at its minimum height.
4. **Pass `src` and `alt`.** `src` is a URL from the same origin as the page, or a `File` or `Blob` that the user attached. `alt` describes the image for screen readers.
5. **Read the result from the `apply` event.** Its payload is an `ExportedImage`: `{ blob, width, height, type }`.

Done when the image shows at the container's height, and `apply` hands a `Blob` to your code.

### Plain JavaScript

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector('#viewer')!, {
  src: '/receipt.jpg',
  alt: 'A receipt',
})

pic.on('apply', ({ blob }) => upload(blob))

// When the element leaves the page:
pic.destroy()
```

Create the viewer once its element exists, in the browser. `destroy()` releases the worker and the memory of the images.

### Vue

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="({ blob }) => upload(blob)" />
  </div>
</template>
```

The methods live on `instance` of the component ref, which is `null` until mount: `pic.value?.instance?.zoomIn()`.

### React

```tsx
import { PaperPic } from '@paperpic/react'
import '@paperpic/react/style.css'

export function Receipt() {
  return (
    <div style={{ height: 480 }}>
      <PaperPic src="/receipt.jpg" alt="A receipt" onApply={({ blob }) => upload(blob)} />
    </div>
  )
}
```

`ref` receives a `PaperPicInstance` with the methods, which is `null` until mount. Events are props: `onApply`, `onChange`, `onDownload`, `onError`, `onLoad`.

### Upload the result

```ts
async function upload(blob: Blob) {
  const body = new FormData()
  body.append('image', blob)
  await fetch('/api/documents', { method: 'POST', body })
}
```

## Common tasks

| Task                                   | How                                                                                                                                                                                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Show a document without editing        | `editable: false`. The toolbar then rotates the display only.                                                                                                                                                                                        |
| Fix the proportions of known documents | `aspectRatio: 210 / 297` for A4. Straighten gives its result that shape, unless the user chooses a paper size on its panel.                                                                                                                          |
| Choose the format of the result        | `output: { type: 'image/jpeg', quality: 0.9 }`                                                                                                                                                                                                       |
| Limit the size of the result           | `maxOutputSize: 2000`, the longest side in pixels                                                                                                                                                                                                    |
| Offer only some tools                  | `tools: ['crop', 'perspective', 'rotate']`                                                                                                                                                                                                           |
| Build your own controls                | `toolbar: false`, then call the methods, such as `edit()` and `apply()`. While a tool is open, show `getState().hint` and disable your Done while `canConfirm` is `false`                                                                            |
| Let the user save the image            | `download: true`. The `download` event can save it another way.                                                                                                                                                                                      |
| Translate the interface                | `labels: { ... }`, a partial object of texts                                                                                                                                                                                                         |
| Bring back the original after an edit  | `reload()`                                                                                                                                                                                                                                           |
| Edit the photo again after Apply       | Set `keepSession: true` to edit the photo again after Apply: Edit resumes the same edits with Undo and Redo instead of starting over, and the exported `blob` is still the full-resolution result. The default `false` ends the session after Apply. |
| Let the wheel scroll a long page       | `wheelZoom: false`                                                                                                                                                                                                                                   |

The tool ids are `'crop'`, `'perspective'` (Straighten, which finds the document as it opens and places the corners on it, and whose paper size the user picks on its panel and `setPaper({ size })` sets while it is open), `'rotate'`, `'flip'`, `'adjust'`, `'finish'` (Clean up) and `'redact'` (Redact, which covers an area that the user draws with a drag, in black or white, chosen with `setRedaction({ color })`). `tools` only chooses the buttons of the edit bar: the methods work with every tool.

## Behavior to plan for

- **The components own the viewer.** In Vue and React, do not call `destroy()`, `setOptions()` or `on()` on the instance: the component destroys the viewer on unmount, the next prop change undoes a `setOptions()`, and the component events replace `on()`. Call the other methods, such as `zoomIn()` or `apply()`.
- **The same `src` keeps the edit.** Passing the value again does not reload the image, so the result of Apply stays on display. Call `reload()` for the original. A new `src` while editing discards the edits.
- Set `keepSession: true` to edit the photo again after Apply: Edit resumes the same edits with Undo and Redo instead of starting over, and the exported `blob` is still the full-resolution result. The default `false` ends the session after Apply.
- **The result format follows the source.** It keeps JPEG, PNG or WebP, read from the extension of the URL or the type of the `File` or `Blob`. A URL without an extension, or any other format, gives PNG. An image in black and white is PNG, to keep the edges of the letters sharp, unless `output.type` says otherwise. The saved filename takes the matching extension.
- **Props compare by contents.** An object or array with the same contents as before, such as an inline `tools` or `output`, changes nothing. A function is new on every render, so build `labels` that hold functions, such as `zoomLevel`, with `computed` in Vue, or outside the component or with `useMemo` in React. Inline event handlers are fine in both.
- **`change` does not report everything.** The user and the methods emit it, and so does Straighten when it finds the document. `setOptions()`, prop changes and a pan never do. A loaded image comes with `load`, and a failed load or Apply with `error`, so read `getState()` again on those to keep controls in step.
- **Options have ranges.** `softness` and `output.quality` go from 0 to 1, `aspectRatio` and `maxOutputSize` are positive, and `output.type` is `'image/jpeg'`, `'image/png'` or `'image/webp'`. Anything else throws a `RangeError` that names the option, from the constructor, `setOptions()` or the props. `setFinish()`, `setAdjustments()`, `setPaper()` and `setRedaction()` throw one too for a value out of range, and `zoomTo()` for `NaN`, which an empty number field gives.
- **Straighten waits for its corners.** It looks for the document as it opens, and `confirmTool()` does nothing until it finds one or the user moves a corner, so a script that opens it and confirms at once leaves no edit. Listen to `change` for `canConfirm`. In a photo where it finds none, only the user can place the corners, so never wait for it without them. Do not add a detection library of your own.
- **Redact hides only in the result.** Its areas become solid pixels when Apply runs. Until then the source is intact, and Undo brings back what an area covers, so upload the `blob` of `apply`, never the original `src`.
- **Errors arrive as an event.** `error` carries `{ error, phase }`. `phase` is `'load'` when the image fails to load, `'preview'` when an edit cannot be shown, and `'apply'` when Apply fails. After a failed preview or Apply, the edit stays open. `apply()` resolves even when Apply fails, so listen to `error` instead of catching it.
- **Server-side rendering works with the components.** In Nuxt or Next.js, they render an empty element on the server and create the viewer in the browser. The React component is already marked `'use client'`.
- **Content Security Policy:** allow `worker-src 'self'` and `img-src blob:`. If the policy restricts Trusted Types policies, add `paperpic` to `trusted-types`. Where it requires Trusted Types, the worker starts only with a `default` policy whose `createScriptURL` accepts its URL, and otherwise the editing runs on the main thread.
- **`icons` is inserted as HTML.** Pass only markup you trust.

## Full reference

For the installed version, read the package itself, where `<package>` is `core`, `vue` or `react`:

- The docs in `node_modules/@paperpic/<package>/dist/docs`: the guide, the reference and the examples, in Markdown.
- The types in `node_modules/@paperpic/<package>/dist/index.d.ts`, with a description and examples.

Online, for the latest version:

- The docs: https://paperpic.dev/reference/options, `/reference/methods`, `/reference/events`, `/reference/types`, `/reference/vue` and `/reference/react`.
- All the docs in one file for agents: https://paperpic.dev/llms-full.txt
