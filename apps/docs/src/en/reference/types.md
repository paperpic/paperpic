---
title: Types
description: Every TypeScript type that PaperPic exports, with its definition, the page that explains it and how to import it from the package you installed.
---

# Types

The reference and the examples name types such as `ExportedImage` or `ToolId`. This page shows what each one holds, so you can type your own code. Each type links to the page that explains it.

Import the types from the package you installed. `@paperpic/vue` and `@paperpic/react` export every type of `@paperpic/core`, so you do not need to install it:

:::tabs key:framework
== JavaScript

```ts
import type { ExportedImage, PaperPicState, ToolId } from '@paperpic/core'
```

== Vue

```ts
import type { ExportedImage, PaperPicState, ToolId } from '@paperpic/vue'
```

== React

```ts
import type { ExportedImage, PaperPicState, ToolId } from '@paperpic/react'
```

:::

In a Nuxt app, import them from `@paperpic/nuxt`, which exports every type of `@paperpic/vue`.

## Options

### `PaperPicOptions`

```ts
interface PaperPicOptions {
  alt?: string
  aspectRatio?: number
  download?: boolean
  editable?: boolean
  filename?: string
  icons?: Partial<PaperPicIcons>
  keepHistory?: boolean
  labels?: Partial<PaperPicLabels>
  maxOutputSize?: number
  output?: PaperPicOutput
  softness?: number
  src?: PaperPicSource
  toolbar?: boolean
  tools?: readonly ToolId[]
  watermark?: string
  wheelZoom?: boolean
}
```

What the constructor and [`setOptions()`](./methods#setoptions) take. In Vue and React, these are the props of the component. [Options](./options) explains each one.

### `PaperPicSource`

```ts
type PaperPicSource = string | Blob
```

The image in [`src`](./options#src): a URL, or a `File` or a `Blob`. The `source` of [`PaperPicDownload`](#paperpicdownload) has the same type.

### `PaperPicOutput`

```ts
interface PaperPicOutput {
  quality?: number
  type?: string
}
```

The format of the edited image, in [`output`](./options#output).

### `ToolId`

```ts
type ToolId = 'adjust' | 'crop' | 'finish' | 'flip' | 'perspective' | 'redact' | 'rotate' | 'watermark'
```

A tool of the edit bar, in [`tools`](./options#tools), [`openTool()`](./methods#opentool) and the `activeTool` of the [state](./state). [`tools`](./options#tools) gives the button of each one.

### `PaperPicLabels`

```ts
interface PaperPicLabels {
  adjust: string
  adjustmentLevel: (name: string, value: number) => string
  adjustUnavailable: string
  applied: string
  apply: string
  applyError: string
  brightness: string
  cancel: string
  cancelTool: string
  confirm: string
  contrast: string
  cornerBottomLeft: string
  cornerBottomRight: string
  cornerKeys: string
  cornerMoved: (corner: string, x: number, y: number) => string
  cornerSelected: (corner: string) => string
  cornerTopLeft: string
  cornerTopRight: string
  crop: string
  cropHint: string
  discard: string
  discardQuestion: string
  download: string
  edit: string
  editBar: string
  editing: string
  finish: string
  finishGray: string
  finishLevel: (percent: number) => string
  finishMono: string
  finishOriginal: string
  finishSensitivity: string
  fitHeight: string
  fitWidth: string
  flip: string
  inUse: string
  keepEditing: string
  loadError: string
  loading: string
  paper: string
  paperA4: string
  paperAuto: string
  paperCard: string
  paperLetter: string
  perspective: string
  perspectiveFound: string
  perspectiveHint: string
  previewError: string
  processing: string
  redact: string
  redactAngle: (degrees: number) => string
  redactArea: string
  redactBlack: string
  redactHint: string
  redactTurn: string
  redactTurnKeys: string
  redactWhite: string
  redo: string
  rotateLeft: string
  rotateRight: string
  sideBottom: string
  sideLeft: string
  sideRight: string
  sideTop: string
  toolbar: string
  undo: string
  viewer: string
  watermark: string
  watermarkHint: string
  watermarkText: string
  zoomIn: string
  zoomLevel: (percent: number) => string
  zoomOut: string
}
```

Every text of the interface, in [`labels`](./options#labels). The texts that include a value, such as the zoom level, are functions. [Labels](./labels) gives the English text of each one.

### `PaperPicIcons`

```ts
interface PaperPicIcons {
  adjust: string
  apply: string
  brightness: string
  cancel: string
  contrast: string
  crop: string
  download: string
  edit: string
  finish: string
  fitHeight: string
  fitWidth: string
  flip: string
  perspective: string
  redact: string
  redo: string
  rotateDocument: string
  rotateLeft: string
  rotateRight: string
  undo: string
  watermark: string
  zoomIn: string
  zoomOut: string
}
```

Every icon of the interface, as the markup of one element, in [`icons`](./options#icons), which gives the buttons of each one.

## State

### `PaperPicState`

```ts
interface PaperPicState {
  activeTool: ToolId | null
  adjustments: { brightness: number, contrast: number }
  busy: boolean
  canApply: boolean
  canConfirm: boolean
  canRedo: boolean
  canUndo: boolean
  finish: { mode: FinishMode, sensitivity: number }
  fit: Fit | null
  hint: string | null
  image: Size | null
  mode: 'view' | 'edit'
  paper: { size: PaperSize }
  redaction: { color: RedactColor }
  rotation: Rotation
  status: 'empty' | 'loading' | 'ready' | 'error'
  watermark: { text: string }
  zoom: number
}
```

What [`getState()`](./methods#getstate) returns and the [`change`](./events#change) event carries. [State](./state) explains each field.

### `FinishMode`

```ts
type FinishMode = 'original' | 'gray' | 'mono'
```

The finish of [Clean up](../guide/tools/clean-up): the original tones, gray, or black and white with `'mono'`. [`setFinish()`](./methods#setfinish) takes it, and the `finish` of the [state](./state) holds it.

### `PaperSize`

```ts
type PaperSize = 'auto' | 'a4' | 'letter' | 'card'
```

The paper that gives its proportions to the result of [Straighten](../guide/tools/straighten#paper-size). [`setPaper()`](./methods#setpaper) takes it, and the `paper` of the [state](./state) holds it.

### `RedactColor`

```ts
type RedactColor = 'black' | 'white'
```

The color that [Redact](../guide/tools/redact) covers with. [`setRedaction()`](./methods#setredaction) takes it, and the `redaction` of the [state](./state) holds it.

### `Fit`

```ts
type Fit = 'image' | 'width' | 'height'
```

How the image fits the viewer: whole, by its width or by its height. [`fit()`](./methods#fit) takes it, and the `fit` of the [state](./state) holds it.

### `Rotation`

```ts
type Rotation = 0 | 90 | 180 | 270
```

How far the image on display is turned, in degrees clockwise, in the `rotation` of the [state](./state).

### `Size`

```ts
interface Size {
  height: number
  width: number
}
```

A width and a height in pixels, such as the `image` of the [state](./state) or what the [`load`](./events#load) event carries.

## Events

### `PaperPicEvents`

```ts
interface PaperPicEvents {
  apply: ExportedImage
  change: PaperPicState
  download: PaperPicDownload
  error: { error: Error, phase: 'load' | 'preview' | 'apply' }
  load: Size
}
```

Each event with what it carries, for [`on()`](./methods#on). [Events](./events) explains each one.

### `ExportedImage`

```ts
interface ExportedImage {
  blob: Blob
  height: number
  type: string
  width: number
}
```

The edited image, which the [`apply`](./events#apply) event carries. `type` is the format of `blob`, which [`output`](./options#output) chooses.

### `PaperPicDownload`

```ts
interface PaperPicDownload {
  filename: string
  preventDefault: () => void
  source: PaperPicSource
}
```

What the [`download`](./events#download) event carries. Call `preventDefault()` to save the file another way.

## Methods

### `ViewPoint`

```ts
interface ViewPoint {
  x: number
  y: number
}
```

A point in CSS pixels from the top left corner of the viewer, for [`zoomTo()`](./methods#zoomto).

## Vue and React

`@paperpic/vue` and `@paperpic/react` also export the types of their component, and `@paperpic/nuxt` exports the same ones as `@paperpic/vue`. [Vue](./vue) and [React](./react) show how to use it.

### `PaperPicInstance`

```ts
type PaperPicInstance = PaperPic
```

The viewer that the component gives you: `instance` in Vue, and what `ref` receives in React. It is the class `PaperPic` of `@paperpic/core`, with every [method](./methods).

### `PaperPicProps`

```ts
interface PaperPicProps extends PaperPicOptions {
  className?: string
  onApply?: (result: PaperPicEvents['apply']) => void
  onChange?: (state: PaperPicEvents['change']) => void
  onDownload?: (download: PaperPicEvents['download']) => void
  onError?: (failure: PaperPicEvents['error']) => void
  onLoad?: (size: PaperPicEvents['load']) => void
  ref?: Ref<PaperPicInstance>
  style?: CSSProperties
}
```

The props of the component in React: the options, plus the classes and styles of its element, a callback for each event, and `ref`. In Vue, the props have the same fields as [`PaperPicOptions`](#paperpicoptions), and the events are component events.
