---
title: CSS tokens
description: The CSS custom properties that theme PaperPic, with light and dark values, plus its stylesheet, cascade layer, public classes and control names.
---

# CSS tokens

The tokens are CSS custom properties that change the look of the component without overriding its rules. Set them on `:root`, on an ancestor of the viewer or on `.paperpic`:

```css
:root {
  --paperpic-color-accent: #c2410c;
  --paperpic-radius: 0;
}
```

| Token                            | Light              | Dark               | Description                                                                                         |
| -------------------------------- | ------------------ | ------------------ | --------------------------------------------------------------------------------------------------- |
| `--paperpic-color-accent`        | `#0a84ff`          | `#5cb5ff`          | Accent of the interface                                                                             |
| `--paperpic-color-dim`           | `rgb(0 0 0 / 50%)` | `rgb(0 0 0 / 50%)` | Darkens the image around a selection                                                                |
| `--paperpic-color-line`          | `#fff`             | `#fff`             | Lines over the image: the outline of a selection, the corner handles and the cross of the magnifier |
| `--paperpic-color-line-shadow`   | `rgb(0 0 0 / 60%)` | `rgb(0 0 0 / 60%)` | The shadow under each line, so it shows on any image                                                |
| `--paperpic-color-surface`       | `#fff`             | `#151e2e`          | Background of the interface                                                                         |
| `--paperpic-color-text`          | `#1a263c`          | `#f2f5f9`          | Text of the interface                                                                               |
| `--paperpic-radius`              | `6px`              | `6px`              | Corner radius of the interface                                                                      |
| `--paperpic-transition-duration` | `0.2s`             | `0.2s`             | Duration of the interface transitions                                                               |

## Dark mode

The color tokens take their light or dark value with `light-dark()`, from the `color-scheme` of the page. Without `color-scheme` they are light. With `color-scheme: dark` they are dark, and with `color-scheme: light dark` they are dark when the system prefers a dark color scheme. [Styling](../guide/styling#dark-mode) shows how to set it.

To choose both values of a token, use `light-dark()` too:

```css
:root {
  --paperpic-color-accent: light-dark(#c2410c, #fb923c);
}
```

The colors that paint over the image, `--paperpic-color-dim`, `--paperpic-color-line` and `--paperpic-color-line-shadow`, have one value for both, because they sit on the photo and not on the interface. A line and its shadow go in pairs: with a dark line, choose a light shadow.

## Stylesheet

Each package ships one stylesheet. Import it once in your app:

:::tabs key:framework
== JavaScript

```ts
import '@paperpic/core/style.css'
```

== Vue

```ts
import '@paperpic/vue/style.css'
```

== React

```ts
import '@paperpic/react/style.css'
```

:::

Its rules live in the `paperpic` cascade layer, so any CSS of yours outside a layer overrides them, whatever its specificity. This includes global resets, such as a rule on `button`. With Tailwind CSS, name the order of the layers, as [Styling](../guide/styling#tailwind) shows.

## Classes {#classes}

These classes are public: their names, and the elements they mark, stay stable between releases. The other classes of the component hold its layout together and can change in any release.

| Class                     | Element                                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `paperpic`                | The root of the viewer                                                                                           |
| `paperpic-button`         | Every button of the toolbar and the edit bar                                                                     |
| `paperpic-button-danger`  | Discard, in the question before discarding the changes                                                           |
| `paperpic-button-primary` | Apply, and Done in every tool                                                                                    |
| `paperpic-button-text`    | The buttons of the question before discarding the changes                                                        |
| `paperpic-edit-bar`       | The edit bar, a card at the bottom while editing                                                                 |
| `paperpic-edit-field`     | The text field of Watermark                                                                                      |
| `paperpic-editing`        | The root, while editing                                                                                          |
| `paperpic-handle`         | A handle of Crop, Straighten or Redact, such as a corner                                                         |
| `paperpic-host`           | The element that the Vue and React components render around the viewer                                           |
| `paperpic-icon`           | The icon of a button                                                                                             |
| `paperpic-status`         | The message that shows, and that screen readers hear, while the image loads or the changes apply, and on failure |
| `paperpic-status-visible` | The message, while it shows in the middle of the viewer                                                          |
| `paperpic-toolbar`        | The toolbar at the right, hidden while editing                                                                   |
| `paperpic-viewport`       | The area that shows the image and takes the keyboard focus                                                       |

Buttons show their state with ARIA attributes, which you can select too:

| Attribute                | State                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `[aria-disabled='true']` | The button cannot act now. It keeps the keyboard focus, so it is not `disabled`                  |
| `[aria-pressed='true']`  | The fit in effect, Fit to width or Fit to height, or the choice of Adjust that the ruler changes |

The hover and these states paint with `box-shadow`, which global resets of buttons leave alone. To restyle them, override `box-shadow` too.

## States {#states}

The root, `.paperpic`, carries the state of the viewer in data attributes, so CSS can follow it:

| Attribute              | Values                                                                       |
| ---------------------- | ---------------------------------------------------------------------------- |
| `data-paperpic-status` | `empty`, `loading`, `ready` or `error`, as `status` in the [state](./state)  |
| `data-paperpic-mode`   | `view` or `edit`                                                             |
| `data-paperpic-tool`   | The id of the open tool, such as `crop`. It is missing while no tool is open |

```css
.paperpic[data-paperpic-status='error'] .paperpic-status-visible {
  color: #b91c1c;
}
```

## Controls {#controls}

Every button, ruler, field and handle carries `data-paperpic-control`, with the key of its [label](./labels). Select it to style one control:

```css
.paperpic-button[data-paperpic-control='edit'] {
  color: var(--paperpic-color-accent);
}
```

| Place                       | Values                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Toolbar                     | `edit`, `zoomIn`, `zoomOut`, `fitWidth`, `fitHeight`, `rotateLeft`, `rotateRight`, `download`                                                                |
| Edit bar                    | `cancel`, `crop`, `perspective`, `rotateLeft`, `flip`, `adjust`, `finish`, `redact`, `watermark`, `undo`, `redo`, `apply`                                    |
| Adjust and Clean up         | `brightness` and `contrast`, the choices and their rulers, `finishOriginal`, `finishGray` and `finishMono`, the finishes, and `finishSensitivity`, its ruler |
| Every tool                  | `cancelTool`, `confirm`                                                                                                                                      |
| Crop, Straighten and Redact | `zoomIn`, `zoomOut`, `cornerTopLeft`, `cornerTopRight`, `cornerBottomRight`, `cornerBottomLeft`                                                              |
| Crop                        | `sideTop`, `sideRight`, `sideBottom`, `sideLeft`                                                                                                             |
| Straighten                  | `paperAuto`, `paperA4`, `paperLetter`, `paperCard`                                                                                                           |
| Redact                      | `redactArea`, `redactTurn`, `redactBlack`, `redactWhite`                                                                                                     |
| Watermark                   | `watermarkText`, its field                                                                                                                                   |
| Question before discarding  | `keepEditing`, `discard`                                                                                                                                     |

`rotateLeft` names two buttons that never show at the same time: the one of a read-only viewer, which turns the display, and the one of the edit bar, which turns the image. So do `zoomIn` and `zoomOut`, in the toolbar and in a panel. `brightness` and `contrast` name a choice and its ruler, which show together: add `button` or `input` to the selector to tell them apart.
