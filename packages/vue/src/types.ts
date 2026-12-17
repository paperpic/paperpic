import type { PaperPic, PaperPicIcons, PaperPicLabels, PaperPicOutput, PaperPicSource, ToolId } from '@paperpic/core'

/** The viewer that the component exposes as `instance`, with the methods of `@paperpic/core`, such as `zoomIn()` or `reload()`. */
export type PaperPicInstance = PaperPic

/**
 * The props of `PaperPic`, which fills its parent element. Give the parent a height, and import the stylesheet once,
 * from `@paperpic/vue/style.css`.
 *
 * @example
 * <script setup lang="ts">
 * import { PaperPic } from '@paperpic/vue'
 * import '@paperpic/vue/style.css'
 * </script>
 *
 * <template>
 *   <div style="height: 480px">
 *     <PaperPic src="/receipt.jpg" alt="A receipt" @apply="({ blob }) => upload(blob)" />
 *   </div>
 * </template>
 */
export interface PaperPicProps {
  /** Describes the image for screen readers. Without it, they skip the image, as they skip an `<img>` with an empty `alt`. */
  alt?: string
  /** The real proportions of the document, as width divided by height, such as `210 / 297` for A4. Without it, straightening estimates them. */
  aspectRatio?: number
  /** Whether the toolbar has a button that saves the image on display, which is the result of the last Apply or else the source. */
  download?: boolean
  /** Whether the image can be edited. With `false` it is a read-only viewer, whose toolbar can also rotate the image. */
  editable?: boolean
  /** The name of the saved file. By default, the name of the source. The extension follows the format of the image. */
  filename?: string
  /**
   * Replaces any of the icons with the markup of one element, such as an `<svg>`. The markup is inserted as HTML, so
   * pass only markup you trust. An empty string leaves the buttons of that icon without one.
   */
  icons?: Partial<PaperPicIcons>
  /**
   * Whether Apply keeps the history, so Edit goes on with the same edits and Undo goes back past the Apply. While the
   * history lasts, the viewer keeps the source, so Undo can show again what Redact covered, and if the user undoes
   * an area and applies again, the result shows it. A new `src`, `reload()` or a change of `editable` ends the
   * history. With `false`, the result of each Apply becomes the image to edit. By default, `true`.
   */
  keepHistory?: boolean
  /** Replaces any of the texts, which are in English by default. */
  labels?: Partial<PaperPicLabels>
  /** The longest side of the edited image, in pixels. By default, it keeps the full resolution. */
  maxOutputSize?: number
  /** The format of the edited image. By default, the format of the source. */
  output?: PaperPicOutput
  /**
   * From 0 to 1. How much gray cleaning up a document keeps, which makes letters easier to read. By default, 0.25.
   * Use 0 for strict black and white, which gives smaller files but breaks thin strokes.
   */
  softness?: number
  /** The image to show: a URL from the same origin, or a file attached on the client. */
  src?: PaperPicSource
  /** Whether to show the built-in toolbar and edit bar. Without them, build your own with the methods of `instance`. */
  toolbar?: boolean
  /** Which tools the edit bar offers. By default, all of them. It only chooses the buttons: the methods work with every tool. */
  tools?: readonly ToolId[]
  /**
   * The text that Watermark proposes, such as what a copy is for, up to 100 characters. Watermark opens with it when
   * the image has no watermark yet, and the user can keep it, change it or remove it. It adds no watermark by itself.
   */
  watermark?: string
  /** Whether the wheel zooms. Turn it off when the viewer sits in a long page. */
  wheelZoom?: boolean
}
