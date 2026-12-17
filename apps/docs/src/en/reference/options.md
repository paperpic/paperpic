---
title: Options
description: Every option of PaperPic, with its type, its default and what it changes, for the constructor, setOptions() and the props of the Vue and React components.
---

# Options

Options set what the viewer shows and what the user can do with it. Pass them when you create the viewer, or change them later with [`setOptions()`](./methods#setoptions). The Vue and React components take them as props with the same names.

```ts
const pic = new PaperPic(container, { src: '/receipt.jpg', alt: 'A receipt' })

pic.setOptions({ editable: false })
```

`setOptions()` changes only the options you pass, and `undefined` brings an option back to its default. It never emits `change`. An option out of its range throws a `RangeError` that names it, such as a `softness` of 2.

## Image

### `src`

- **Type:** [`PaperPicSource`](./types#paperpicsource)
- **Default:** none

The image to show: a URL, or a `File` or a `Blob`. An image from another origin shows, but cannot be edited: [Loading images](../guide/loading#fetch) explains why, and what to do.

Passing the same value again does not reload the image, so the result of an edit stays on display. Call [`reload()`](./methods#reload) to bring back the original. A new value while editing discards the edits.

### `alt`

- **Type:** `string`
- **Default:** `''`

Describes the image for screen readers. Without it, screen readers skip the image, as they skip an `<img>` with an empty `alt`.

## Interface

### `editable`

- **Type:** `boolean`
- **Default:** `true`

Whether the user can edit the image. With `false`, it is a read-only viewer, and its toolbar adds buttons to rotate the image. That rotation only changes the display. Changing this option while editing discards the edits.

### `keepHistory`

- **Type:** `boolean`
- **Default:** `true`

Whether Apply keeps the history. By default, a user who presses Edit after Apply goes on with the same edits, and Undo goes back past the Apply, as far as the original. Cancel goes back to the last Apply. With `false`, Apply empties the history, and the next edit starts from the result.

While the history lasts, the viewer keeps the source, so Undo can show again what [Redact](../guide/tools/redact) covered. The result leaves it out only while the area stays in the edits: if the user undoes it and applies again, the new result shows it. Turn this option off when the screen must not show it again, and do not call [`reload()`](./methods#reload), which loads the original `src`. A new `src`, `reload()` and a change of `editable` end the history, and so does turning this option off after an Apply. [Editing](../guide/editing#apply) explains the flow.

### `toolbar`

- **Type:** `boolean`
- **Default:** `true`

Whether to show the built-in toolbar and edit bar. Without them, build your own controls with the [methods](./methods).

### `tools`

- **Type:** [`readonly ToolId[]`](./types#toolid)
- **Default:** every tool

The tools the edit bar offers. They keep the order of this table, whatever the order of the array. It only chooses the buttons: the [methods](./methods) work with every tool.

| Id              | Button                              |
| --------------- | ----------------------------------- |
| `'crop'`        | Crop                                |
| `'perspective'` | Straighten                          |
| `'rotate'`      | Rotate left                         |
| `'flip'`        | Flip                                |
| `'adjust'`      | Adjust, for brightness and contrast |
| `'finish'`      | Clean up                            |
| `'redact'`      | Redact                              |
| `'watermark'`   | Watermark                           |

### `wheelZoom`

- **Type:** `boolean`
- **Default:** `true`

Whether the wheel zooms the image. Turn it off when the viewer sits in a long page, so the wheel scrolls the page. A pinch on a trackpad stops zooming the image too, because the browser reports it as the wheel.

### `download`

- **Type:** `boolean`
- **Default:** `false`

Whether the toolbar has a button that saves the image on display: the result of the last Apply, or else the source. The button is hidden while editing. The [`download`](./events#download) event lets you save the file another way. Before the first Apply, a `src` from another origin opens in the browser instead of saving: [Saving the result](../guide/saving#download) explains what to do.

### `labels`

- **Type:** [`Partial<PaperPicLabels>`](./types#paperpiclabels)
- **Default:** the English texts

Replaces any of the texts that the component shows or announces. [Labels](./labels) lists every key.

### `icons`

- **Type:** [`Partial<PaperPicIcons>`](./types#paperpicicons)
- **Default:** the built-in icons

Replaces any of the icons with your own markup of one element, such as an `<svg>`. The markup goes into the page as HTML, so pass only markup you trust. An empty string leaves the buttons of that icon without one. [Styling](../guide/styling#icons) shows an example.

Each key names an icon, and some icons appear on two buttons:

| Key              | Button                                             |
| ---------------- | -------------------------------------------------- |
| `adjust`         | Adjust                                             |
| `apply`          | Apply, and Done in every tool                      |
| `brightness`     | Brightness, in the panel of Adjust                 |
| `cancel`         | Cancel, and Cancel this tool                       |
| `contrast`       | Contrast, in the panel of Adjust                   |
| `crop`           | Crop                                               |
| `download`       | Download                                           |
| `edit`           | Edit                                               |
| `finish`         | Clean up                                           |
| `fitHeight`      | Fit to height                                      |
| `fitWidth`       | Fit to width                                       |
| `flip`           | Flip                                               |
| `perspective`    | Straighten                                         |
| `redact`         | Redact                                             |
| `redo`           | Redo                                               |
| `rotateDocument` | Rotate left, in the edit bar                       |
| `rotateLeft`     | Rotate left, in the toolbar of a read-only viewer  |
| `rotateRight`    | Rotate right, in the toolbar of a read-only viewer |
| `undo`           | Undo                                               |
| `watermark`      | Watermark                                          |
| `zoomIn`         | Zoom in                                            |
| `zoomOut`        | Zoom out                                           |

## Result

### `output`

- **Type:** [`PaperPicOutput`](./types#paperpicoutput)
- **Default:** the format of the source, or PNG

The format of the edited image. `type` is `'image/jpeg'`, `'image/png'` or `'image/webp'`, and `quality` goes from 0 to 1 for JPEG and WebP, with `0.92` by default.

Without a `type`, an image in black and white is PNG, because JPEG would damage its sharp edges. Any other image keeps the format of the source when it is JPEG, PNG or WebP, which PaperPic reads from the extension of the URL or the type of the `File` or `Blob`. Otherwise, the result is PNG, as it is when the browser cannot encode the format.

### `maxOutputSize`

- **Type:** `number`
- **Default:** the full resolution

The longest side of the edited image, in pixels. A larger result is scaled down.

### `filename`

- **Type:** `string`
- **Default:** the name of the source

The name of the saved file. Give it without an extension: PaperPic adds the one of the format, so a `receipt.jpg` in black and white saves as `receipt.png`. When the source has no name, such as a `Blob`, the file is called `image`. Before the first Apply, a URL without an extension saves without one, because its format is unknown.

## Tools

### `aspectRatio`

- **Type:** `number`
- **Default:** estimated

The real proportions of the document, as width divided by height, such as `210 / 297` for an A4 sheet. Straighten gives its result these proportions. Without them, it estimates them from the photo. Crop does not use them: its rectangle stays free. The user can choose a [paper size](../guide/tools/straighten#paper-size) on the panel of Straighten instead, which wins over this option for that straightening.

### `softness`

- **Type:** `number`, from 0 to 1
- **Default:** `0.25`

How much gray black and white keeps at the edges of the letters, which makes them easier to read. Use `0` for strict black and white, which gives smaller files but breaks thin strokes.

### `watermark`

- **Type:** `string`, up to 100 characters
- **Default:** none

The text that [Watermark](../guide/tools/watermark#propose) proposes, such as what a copy is for. Watermark opens with it while the image has no watermark, and the user can keep it, change it or remove it. It adds no watermark by itself: [`setWatermark()`](./methods#setwatermark) adds one from code.
