---
title: Tipos
description: Cada tipo de TypeScript que exporta PaperPic, con su definición, la página que lo explica y cómo importarlo del paquete que instalaste.
---

# Tipos

La referencia y los ejemplos nombran tipos como `ExportedImage` o `ToolId`. Esta página muestra qué contiene cada uno, para que puedas tipar tu propio código. Cada tipo enlaza a la página que lo explica.

Importa los tipos del paquete que instalaste. `@paperpic/vue` y `@paperpic/react` exportan todos los tipos de `@paperpic/core`, así que no hace falta instalarlo:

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

En una app de Nuxt, impórtalos desde `@paperpic/nuxt`, que exporta todos los tipos de `@paperpic/vue`.

## Opciones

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

Lo que reciben el constructor y [`setOptions()`](./methods#setoptions). En Vue y React, son las props del componente. [Opciones](./options) explica cada una.

### `PaperPicSource`

```ts
type PaperPicSource = string | Blob
```

La imagen de [`src`](./options#src): una URL, o un `File` o un `Blob`. El `source` de [`PaperPicDownload`](#paperpicdownload) tiene el mismo tipo.

### `PaperPicOutput`

```ts
interface PaperPicOutput {
  quality?: number
  type?: string
}
```

El formato de la imagen editada, en [`output`](./options#output).

### `ToolId`

```ts
type ToolId = 'adjust' | 'crop' | 'finish' | 'flip' | 'perspective' | 'redact' | 'rotate' | 'watermark'
```

Una herramienta de la barra de edición, en [`tools`](./options#tools), [`openTool()`](./methods#opentool) y el `activeTool` del [estado](./state). [`tools`](./options#tools) indica el botón de cada una.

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

Cada texto de la interfaz, en [`labels`](./options#labels). Los textos que incluyen un valor, como el nivel de zoom, son funciones. [Textos de la interfaz](./labels) da el texto en inglés de cada uno.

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

Cada icono de la interfaz, como el marcado de un elemento, en [`icons`](./options#icons), que indica los botones de cada uno.

## Estado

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

Lo que devuelve [`getState()`](./methods#getstate) y envía el evento [`change`](./events#change). [Estado](./state) explica cada campo.

### `FinishMode`

```ts
type FinishMode = 'original' | 'gray' | 'mono'
```

El acabado de [Limpiar](../guide/tools/clean-up): los tonos originales, gris, o blanco y negro con `'mono'`. Lo recibe [`setFinish()`](./methods#setfinish), y lo guarda el `finish` del [estado](./state).

### `PaperSize`

```ts
type PaperSize = 'auto' | 'a4' | 'letter' | 'card'
```

El papel que da sus proporciones al resultado de [Enderezar](../guide/tools/straighten#paper-size). Lo recibe [`setPaper()`](./methods#setpaper), y lo guarda el `paper` del [estado](./state).

### `RedactColor`

```ts
type RedactColor = 'black' | 'white'
```

El color con el que cubre [Tapar](../guide/tools/redact). Lo recibe [`setRedaction()`](./methods#setredaction), y lo guarda el `redaction` del [estado](./state).

### `Fit`

```ts
type Fit = 'image' | 'width' | 'height'
```

Cómo encaja la imagen en el visor: entera, por su ancho o por su alto. Lo recibe [`fit()`](./methods#fit), y lo guarda el `fit` del [estado](./state).

### `Rotation`

```ts
type Rotation = 0 | 90 | 180 | 270
```

Cuánto está girada la imagen en pantalla, en grados en el sentido de las agujas del reloj, en el `rotation` del [estado](./state).

### `Size`

```ts
interface Size {
  height: number
  width: number
}
```

Un ancho y un alto en píxeles, como el `image` del [estado](./state) o lo que envía el evento [`load`](./events#load).

## Eventos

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

Cada evento con sus datos, para [`on()`](./methods#on). [Eventos](./events) explica cada uno.

### `ExportedImage`

```ts
interface ExportedImage {
  blob: Blob
  height: number
  type: string
  width: number
}
```

La imagen editada, que entrega el evento [`apply`](./events#apply). `type` es el formato de `blob`, que elige [`output`](./options#output).

### `PaperPicDownload`

```ts
interface PaperPicDownload {
  filename: string
  preventDefault: () => void
  source: PaperPicSource
}
```

Los datos del evento [`download`](./events#download). Llama a `preventDefault()` para guardar el archivo de otra forma.

## Métodos

### `ViewPoint`

```ts
interface ViewPoint {
  x: number
  y: number
}
```

Un punto en píxeles CSS desde la esquina superior izquierda del visor, para [`zoomTo()`](./methods#zoomto).

## Vue y React

`@paperpic/vue` y `@paperpic/react` también exportan los tipos de su componente, y `@paperpic/nuxt` exporta los mismos que `@paperpic/vue`. [Vue](./vue) y [React](./react) muestran cómo usarlo.

### `PaperPicInstance`

```ts
type PaperPicInstance = PaperPic
```

El visor que te da el componente: `instance` en Vue, y lo que recibe `ref` en React. Es la clase `PaperPic` de `@paperpic/core`, con todos los [métodos](./methods).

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

Las props del componente en React: las opciones, más las clases y los estilos de su elemento, un callback por cada evento y `ref`. En Vue, las props tienen los mismos campos que [`PaperPicOptions`](#paperpicoptions), y los eventos son eventos del componente.
