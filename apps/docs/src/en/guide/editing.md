---
title: Editing
description: How the edit mode of PaperPic works, from the Edit button to Apply, with the tools, Undo and Redo, the preview and the events your code receives.
---

# Editing

A photo of a document usually needs a few fixes before it is worth keeping. The edit mode groups them: the user makes the changes, checks them, and applies them all at once. The [playground](../playground) has the whole edit mode to try.

## The edit flow

1. The user presses Edit, the pencil in the toolbar. The toolbar hides, so nothing covers the image, and the edit bar appears at the bottom of the viewer.
2. Rotate left and Flip add an edit at once. The other tools open a panel in the edit bar, and Done adds what the user chose there as one edit. Undo and Redo move through the edits.
3. Apply computes the result and goes back to viewing. Cancel discards the edits since the last Apply, and asks first when there are some.

Nothing changes the image until Apply. Before that, the edits are a list that the viewer previews.

In a narrow viewer, the edit bar has two rows: the tools, or the panel of the open tool, above, and below, Cancel at the left and Apply, or Done, at the right. From 38rem wide, everything fits on one row. Either way, the bar keeps its height when a tool opens, so the image keeps its place. A dot marks Adjust, Clean up and Watermark while their setting is in effect.

## Tools

| Tool                                   | What it does                                                           | Id            |
| -------------------------------------- | ---------------------------------------------------------------------- | ------------- |
| [Crop](./tools/crop)                   | Keeps the part of the image inside four corners                        | `crop`        |
| [Straighten](./tools/straighten)       | Turns a photo taken at an angle into a flat page                       | `perspective` |
| [Rotate left](./tools/rotate-and-flip) | Turns the image a quarter turn to the left                             | `rotate`      |
| [Flip](./tools/rotate-and-flip)        | Mirrors the image left to right                                        | `flip`        |
| [Adjust](./tools/adjust)               | Changes the brightness and the contrast                                | `adjust`      |
| [Clean up](./tools/clean-up)           | Turns the document gray, or into crisp black and white without shadows | `finish`      |
| [Redact](./tools/redact)               | Covers an area with solid black or white                               | `redact`      |
| [Watermark](./tools/watermark)         | Repeats a line of text over the whole image                            | `watermark`   |

The [`tools`](../reference/options#tools) option chooses which ones the edit bar offers:

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  tools: ['crop', 'perspective', 'rotate'],
})
```

== Vue

```vue
<script setup lang="ts">
import type { ToolId } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']
</script>

<template>
  <PaperPic src="/receipt.jpg" :tools />
</template>
```

== React

```tsx
import type { ToolId } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']

export function Receipt() {
  return <PaperPic src="/receipt.jpg" tools={tools} />
}
```

:::

Crop, Straighten, Redact, Adjust, Clean up and Watermark open a panel in place of the tools. While one of them is open, the other tools, Undo, Redo and Apply wait. Done, or `Enter`, adds what the tool chose to the edits, and Cancel this tool, or `Esc`, discards it.

Inside a panel, the image looks as the result will, Clean up and the watermark included. Crop and Straighten show it without the watermark, which is laid out again over the image they leave, and Straighten also shows the photo without black and white, so the edges of the paper stay visible.

## Preview and Apply {#apply}

While editing, the viewer previews the edits on a copy of the image of about 2 megapixels, so it stays fast with large photos. Zoomed in, the preview looks softer than the result. Apply computes every edit at full resolution, or at [`maxOutputSize`](../reference/options#maxoutputsize), in a Web Worker.

Apply cannot be interrupted. It blocks the controls and shows a message while it runs. Then the result takes the place of the image on display, and the viewer goes back to the view mode. If Apply fails, the edit stays open, so the user can try again.

The history outlives Apply. When the user presses Edit again, the same edits come back, and Undo goes back past the Apply, as far as the original. Apply is available again once something changes, and Cancel goes back to the last Apply. Each Apply computes its result from the original, so your code only needs the last one. To start each edit from the result instead, set [`keepHistory: false`](../reference/options#keephistory).

## What your code receives

| Event    | When                                                                   |
| -------- | ---------------------------------------------------------------------- |
| `apply`  | When the result is ready, with `{ blob, width, height, type }`         |
| `change` | Each time the user or a method changes the [state](../reference/state) |
| `error`  | When the image cannot be loaded, or an edit cannot be shown or applied |

:::tabs key:framework
== JavaScript

```ts
pic.on('apply', ({ blob }) => upload(blob))
pic.on('error', ({ error }) => console.error(error))
```

== Vue

```vue
<PaperPic
  src="/receipt.jpg"
  @apply="({ blob }) => upload(blob)"
  @error="({ error }) => console.error(error)"
/>
```

== React

```tsx
<PaperPic
  src="/receipt.jpg"
  onApply={({ blob }) => upload(blob)}
  onError={({ error }) => console.error(error)}
/>
```

:::

## What discards the edits

- Cancel, after the user confirms, or [`cancel()`](../reference/methods#cancel), which does not ask.
- A new `src`, or [`reload()`](../reference/methods#reload), while editing.
- A change of `editable` while editing.
- Turning [`keepHistory`](../reference/options#keephistory) off while editing after an Apply.

After Apply, passing the same `src` again does nothing, so the result stays on display. [`reload()`](../reference/methods#reload) brings back the original and ends the history.

## Keyboard

With the focus on the viewer, keys undo, redo, confirm and cancel. [Accessibility](./accessibility#keyboard) lists every key.
