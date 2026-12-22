---
layout: home
title: PaperPic
titleTemplate: Document scanner and image viewer for the web
description: "Open-source document scanner and image viewer for web apps: straighten, crop and clean up photos of receipts and invoices. JavaScript, Vue, React and Nuxt."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: An open-source document scanner for your web app
  tagline: Let users straighten, crop and clean up photos of receipts, invoices and other documents, and let reviewers read them with zoom. JavaScript, Vue, React or Nuxt, and nothing leaves the device until your code sends it.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Playground
      link: /playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "Viewer"
    details: "Zoom with the buttons, the wheel or a pinch, pan, and fit the width of long receipts. Read-only when you need it."
    link: /guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "Straighten and crop"
    details: "Turn a photo taken at an angle into a flat page, with its proportions estimated or set. The viewer finds the corners, and you can drag them."
    link: /guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "Clean up"
    details: "Turn a shadowed photo into crisp black and white, and adjust brightness and contrast for color documents."
    link: /guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "Redact"
    details: "Cover an account number, a signature or a face with solid black or white. The result no longer holds what was under it."
    link: /guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "Watermark"
    details: "Repeat a line of text over the whole image, such as what a copy is for, so the copy is harder to use for anything else."
    link: /guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "Full resolution"
    details: "Apply hands your code the edited image as a Blob, processed in a Web Worker so the page stays responsive."
    link: /guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "Accessible"
    details: "Keyboard shortcuts, corner handles that move with the arrow keys, and announcements for screen readers."
    link: /guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "Any framework"
    details: "One core for plain JavaScript, thin wrappers for Vue and React, a module for Nuxt, no runtime dependencies, and under 40 kB gzipped with its styles."
    link: /guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "Compare the photo and the result"
  beforeLabel: "Photo"
  afterLabel: "PaperPic"
  beforeAlt: "Photo of a receipt on a table, taken at an angle and partly in shadow"
  afterAlt: "The same receipt, straightened and cleaned up into black and white"
---

## Start in a few lines

Install the package for your framework, give the container a height, and listen to Apply:

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'A receipt' })
pic.on('apply', ({ blob }) => upload(blob))
```

== Vue

```sh
npm install @paperpic/vue
```

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'
</script>

<template>
  <PaperPic src="/receipt.jpg" alt="A receipt" @apply="({ blob }) => upload(blob)" />
</template>
```

== React

```sh
npm install @paperpic/react
```

```tsx
import { PaperPic } from '@paperpic/react'
import '@paperpic/react/style.css'

export function Receipt() {
  return <PaperPic src="/receipt.jpg" alt="A receipt" onApply={({ blob }) => upload(blob)} />
}
```

:::

In Nuxt, install [`@paperpic/nuxt`](./reference/nuxt) and add it to `modules`: your templates then use `<PaperPic>` without importing anything.

[Getting started](./guide/getting-started) covers the installation and every step.
