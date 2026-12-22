# @paperpic/vue

An open-source document scanner and image viewer for web apps. Users straighten, crop and clean up photos of receipts, invoices and other documents, and reviewers read them with zoom.

**[Docs](https://paperpic.dev) · [Playground](https://paperpic.dev/playground) · [Try it in StackBlitz](https://stackblitz.com/github/paperpic/paperpic/tree/development/starters/vue?file=src/App.vue) · [GitHub](https://github.com/paperpic/paperpic)**

<p align="center">
<img src="https://paperpic.dev/demo.gif" alt="A photo of a receipt taken at an angle: PaperPic finds the receipt, straightens it, cleans it up into black and white, covers its tax number, adds a watermark that says what the copy is for and applies the edit" width="720">
</p>

Vue 3 component of PaperPic, the document scanner and image viewer.

## Features

- **Nothing leaves the browser**: no server and no requests of its own, so the image stays on the device until your code sends it
- **Straighten** photos taken at an angle, whose document the viewer finds, to the proportions of A4, Letter or a card, **crop**, **rotate** in 90° steps and **flip**
- **Clean up** into gray, or into crisp black and white without shadows, and adjust **brightness and contrast**
- **Redact** what must not be shared with solid black or white, written into the pixels of the result
- **Watermark** a copy with what it is for, a line of text repeated over the whole image
- **Undo and redo** every edit, even after you apply, and get the result as a `Blob`
- **Off the main thread**: image processing runs in a Web Worker
- **Keyboard and screen readers**, dark mode that follows `color-scheme`, and CSS tokens for your own theme
- A thin wrapper over [`@paperpic/core`](https://www.npmjs.com/package/@paperpic/core), with props and events for Vue 3

## Installation

```sh
pnpm add @paperpic/vue
```

`@paperpic/vue` requires Vue 3.5 or newer. In a Nuxt 4 app, install [`@paperpic/nuxt`](https://www.npmjs.com/package/@paperpic/nuxt) instead and add it to the `modules` of `nuxt.config.ts`: the module then sets up this component and its stylesheet for you.

## Usage

The viewer fills its parent element, so give the parent a height:

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'

function save({ blob }: ExportedImage) {
  // Upload the edited image
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="save" />
  </div>
</template>
```

The pencil opens the edit mode. When the user applies the changes, the result replaces the image on display and the `apply` event carries it. With `:editable="false"` it is a read-only viewer.

## Documentation

[paperpic.dev](https://paperpic.dev) has the [guide](https://paperpic.dev/guide/introduction), the [props, events and methods of the component](https://paperpic.dev/reference/vue), and a [playground](https://paperpic.dev/playground).

The package also ships these docs in English, for the version you install, in `dist/docs`. AI coding tools can read them in `node_modules` without the network.
