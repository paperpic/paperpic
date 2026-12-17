---
title: Типы
description: Все типы TypeScript, которые экспортирует PaperPic, с их определениями, страницами с пояснениями и способом импорта из установленного пакета.
---

# Типы

В справочнике и примерах встречаются типы вроде `ExportedImage` или `ToolId`. На этой странице показано, что содержит каждый из них, чтобы вы могли типизировать свой код. Каждый тип ссылается на страницу, где он описан.

Импортируйте типы из установленного пакета. `@paperpic/vue` и `@paperpic/react` экспортируют все типы `@paperpic/core`, так что устанавливать его не нужно:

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

В приложении на Nuxt импортируйте их из `@paperpic/nuxt`: он экспортирует все типы `@paperpic/vue`.

## Опции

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

То, что принимают конструктор и [`setOptions()`](./methods#setoptions). Во Vue и React это пропсы компонента. Каждая из них описана в разделе [Опции](./options).

### `PaperPicSource`

```ts
type PaperPicSource = string | Blob
```

Изображение в [`src`](./options#src): URL, `File` или `Blob`. У `source` в [`PaperPicDownload`](#paperpicdownload) тот же тип.

### `PaperPicOutput`

```ts
interface PaperPicOutput {
  quality?: number
  type?: string
}
```

Формат отредактированного изображения в [`output`](./options#output).

### `ToolId`

```ts
type ToolId = 'adjust' | 'crop' | 'finish' | 'flip' | 'perspective' | 'redact' | 'rotate' | 'watermark'
```

Инструмент панели редактирования в [`tools`](./options#tools), [`openTool()`](./methods#opentool) и в `activeTool` [состояния](./state). В [`tools`](./options#tools) указана кнопка каждого из них.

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

Все тексты интерфейса в [`labels`](./options#labels). Тексты со значением, например уровень масштаба, — это функции. Английский текст каждого из них приведён в разделе [Подписи](./labels).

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

Все значки интерфейса в виде разметки одного элемента в [`icons`](./options#icons), где указаны кнопки каждого из них.

## Состояние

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

То, что возвращает [`getState()`](./methods#getstate) и передаёт событие [`change`](./events#change). Каждое поле описано в разделе [Состояние](./state).

### `FinishMode`

```ts
type FinishMode = 'original' | 'gray' | 'mono'
```

Обработка в [«Очистить»](../guide/tools/clean-up): исходные тона, серый или чёрно-белый с `'mono'`. Её принимает [`setFinish()`](./methods#setfinish), а хранит `finish` [состояния](./state).

### `PaperSize`

```ts
type PaperSize = 'auto' | 'a4' | 'letter' | 'card'
```

Бумага, которая задаёт пропорции результата [«Выровнять»](../guide/tools/straighten#paper-size). Её принимает [`setPaper()`](./methods#setpaper), а хранит `paper` [состояния](./state).

### `RedactColor`

```ts
type RedactColor = 'black' | 'white'
```

Цвет, которым закрашивает [«Закрасить»](../guide/tools/redact). Его принимает [`setRedaction()`](./methods#setredaction), а хранит `redaction` [состояния](./state).

### `Fit`

```ts
type Fit = 'image' | 'width' | 'height'
```

Как изображение вписывается в просмотрщик: целиком, по ширине или по высоте. Его принимает [`fit()`](./methods#fit), а хранит `fit` [состояния](./state).

### `Rotation`

```ts
type Rotation = 0 | 90 | 180 | 270
```

На сколько повёрнуто показанное изображение, в градусах по часовой стрелке, в `rotation` [состояния](./state).

### `Size`

```ts
interface Size {
  height: number
  width: number
}
```

Ширина и высота в пикселях, например `image` [состояния](./state) или то, что передаёт событие [`load`](./events#load).

## События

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

Каждое событие и то, что оно передаёт, для [`on()`](./methods#on). Каждое из них описано в разделе [События](./events).

### `ExportedImage`

```ts
interface ExportedImage {
  blob: Blob
  height: number
  type: string
  width: number
}
```

Отредактированное изображение, которое передаёт событие [`apply`](./events#apply). `type` — формат `blob`, который выбирает [`output`](./options#output).

### `PaperPicDownload`

```ts
interface PaperPicDownload {
  filename: string
  preventDefault: () => void
  source: PaperPicSource
}
```

То, что передаёт событие [`download`](./events#download). Вызовите `preventDefault()`, чтобы сохранить файл иначе.

## Методы

### `ViewPoint`

```ts
interface ViewPoint {
  x: number
  y: number
}
```

Точка в CSS-пикселях от левого верхнего угла просмотрщика для [`zoomTo()`](./methods#zoomto).

## Vue и React

`@paperpic/vue` и `@paperpic/react` также экспортируют типы своего компонента, а `@paperpic/nuxt` — те же типы, что и `@paperpic/vue`. Как их использовать, показано на страницах [Vue](./vue) и [React](./react).

### `PaperPicInstance`

```ts
type PaperPicInstance = PaperPic
```

Просмотрщик, который даёт компонент: `instance` во Vue и то, что получает `ref` в React. Это класс `PaperPic` из `@paperpic/core` со всеми [методами](./methods).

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

Пропсы компонента в React: опции, а также классы и стили его элемента, колбэк для каждого события и `ref`. Во Vue у пропсов те же поля, что у [`PaperPicOptions`](#paperpicoptions), а события — это события компонента.
