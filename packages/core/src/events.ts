import type { PaperPicDownload } from './pipeline/download'
import type { ExportedImage } from './pipeline/export'
import type { FinishMode } from './pipeline/operations'
import type { PaperSize } from './processing/paper'
import type { RedactColor } from './processing/redact'
import type { Rotation } from './processing/rotate'
import type { Size } from './processing/types'
import type { Fit } from './state/view'
import type { ToolId } from './tools/types'

/**
 * What the viewer is showing, which `getState()` returns and the `change` event carries.
 *
 * @see https://paperpic.dev/reference/state
 */
export interface PaperPicState {
  /** The open tool, such as Crop or Adjust, or `null`. Done or Cancel closes it. */
  activeTool: ToolId | null
  /**
   * The brightness and contrast, each from -1 to 1, where 0 leaves the image as it is. Black and white leaves them out.
   * While Adjust is open, the values it shows, which Done would keep.
   */
  adjustments: { brightness: number, contrast: number }
  /** Whether the changes are being applied. */
  busy: boolean
  /**
   * Whether there are changes to apply, which is only while editing, when the edits differ from those of the last
   * Apply. Rotations and flips that cancel out are no change.
   */
  canApply: boolean
  /**
   * Whether `confirmTool()` can keep what the open tool shows, which is when Done is available. Straighten waits until
   * it finds the document or a corner moves. It is `false` with no tool open.
   */
  canConfirm: boolean
  /** Whether there is an edit to bring back, which is only while editing. */
  canRedo: boolean
  /** Whether there is an edit to undo, which is only while editing. After an Apply, it can be one from before it. */
  canUndo: boolean
  /**
   * The finish of the image, and the sensitivity of black and white, from 0 to 1. While Clean up is open, what it
   * shows, which Done would keep.
   */
  finish: { mode: FinishMode, sensitivity: number }
  /** The fit in effect, or `null` once the user has zoomed by hand. */
  fit: Fit | null
  /**
   * What the open tool asks of the user, as the built-in edit bar shows it, such as "Drag the corners or the sides", or `null`.
   * An interface of your own shows it, because with `toolbar: false` nothing else does.
   */
  hint: string | null
  /**
   * The size of the image in pixels, at full resolution and with the edits so far, but without the turn of `rotation`,
   * or `null` if there is none.
   */
  image: Size | null
  /** Whether the user is viewing or editing the image. */
  mode: 'view' | 'edit'
  /** The paper size on the panel of Straighten while it is open, and `'auto'` otherwise. */
  paper: { size: PaperSize }
  /** The color that Redact covers with: the one it shows while open, and the next one otherwise. */
  redaction: { color: RedactColor }
  /** How far the image on display is turned from `image`, in degrees clockwise. */
  rotation: Rotation
  /** Whether there is an image, and whether it loaded. */
  status: 'empty' | 'loading' | 'ready' | 'error'
  /**
   * The text that the watermark repeats over the image, or an empty string for none. While Watermark is open, the text
   * of its field, which Done would keep.
   */
  watermark: { text: string }
  /** Screen pixels per image pixel. */
  zoom: number
}

/**
 * Each event of `on()`, with what it carries.
 *
 * @see https://paperpic.dev/reference/events
 */
export interface PaperPicEvents {
  /** Apply finished, from the button, `Enter` or `apply()`. The result is already on display. */
  apply: ExportedImage
  /**
   * The user or a method changed the state, such as the zoom or the edit, or Straighten found the document. A loaded
   * image comes with `load`, and a failed Apply with `error`, instead. A pan, `setOptions()` and the props of the
   * components never trigger it.
   */
  change: PaperPicState
  /** The image is about to be saved. Call `preventDefault()` to save it another way. */
  download: PaperPicDownload
  /**
   * Something failed. `phase` says what: `'load'` for the image, `'preview'` for the pixels of an edit on display,
   * which leaves the edit open, and `'apply'` for the changes.
   */
  error: { error: Error, phase: 'load' | 'preview' | 'apply' }
  /** The image of `src` is ready, also after `reload()`. Apply does not trigger it. */
  load: Size
}

export type Listener<Name extends keyof PaperPicEvents> = (payload: PaperPicEvents[Name]) => void

/** The `Error` that the `error` event carries, also when something threw another value, such as a string. */
export function asError(cause: unknown): Error {
  return cause instanceof Error
    ? cause
    : new Error(String(cause), { cause })
}

/** The listeners of each event. */
export class Emitter {
  private readonly listeners: { [Name in keyof PaperPicEvents]: Set<Listener<Name>> } = {
    apply: new Set(),
    change: new Set(),
    download: new Set(),
    error: new Set(),
    load: new Set(),
  }

  /** Adds a listener, and returns the function that removes it. */
  on<Name extends keyof PaperPicEvents>(name: Name, listener: Listener<Name>): () => void {
    this.listeners[name].add(listener)
    return () => this.listeners[name].delete(listener)
  }

  /**
   * Tells the listeners of an event. A listener that throws is the app failing, not the viewer, so the page gets its
   * error as any uncaught one, the other listeners still run, and it never looks like a failed load or Apply.
   */
  emit<Name extends keyof PaperPicEvents>(name: Name, payload: PaperPicEvents[Name]): void {
    for (const listener of this.listeners[name]) {
      try {
        listener(payload)
      }
      catch (error) {
        reportError(error)
      }
    }
  }

  clear(): void {
    for (const listeners of Object.values(this.listeners)) {
      listeners.clear()
    }
  }
}
