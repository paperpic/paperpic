import type { LoadedImage } from './load-image'
import type { Operation } from './operations'
import type { Preview, PreviewRunner } from './preview'
import type { ToneStep } from './steps'
import { adjustSetting, previewRedaction, toneStep, toPreviewSteps } from './operations'
import { renderPreview } from './preview'
import { PreviewQueue } from './preview-queue'

/** What a preview shows. */
export interface PreviewEdits {
  done: readonly Operation[]
  /** The edit whose tones an open tool shows, even when they change nothing, or `null` if it shows none. */
  draft: Operation | null
  /** Whether to leave out black and white. */
  withoutThreshold: boolean
}

/** What the controller asks of the viewer. */
export interface PreviewHost {
  /** Runs when the pixels on display change. `sameSize` says whether the image keeps its size. */
  changed: (sameSize: boolean) => void
  /** The edits of this moment. */
  edits: () => PreviewEdits
  /** Receives the failure of the latest preview. */
  failed: (cause: unknown) => void
  image: () => LoadedImage | null
  /** Runs once a preview that arrived is on display, with the latest tones. */
  ready: () => void
  /** Runs when the preview on display has other tones. */
  repaint: () => void
  runner: PreviewRunner
}

const NO_PREVIEW = JSON.stringify({ steps: [], tone: null })

/**
 * The tones that the preview paints: those of the edits, with what an open tool shows instead of its own. An open tool
 * that changes the tones needs some to change, even when they change nothing, so that its ruler, or a choice between
 * the original and gray, only repaints.
 */
function previewTone({ done, draft, withoutThreshold }: PreviewEdits): ToneStep | null {
  const operations = draft
    ? [...done, draft]
    : done
  const tone = toneStep(operations)
  if (tone?.type === 'threshold' && withoutThreshold) {
    return null
  }
  return tone ?? (draft
    ? {
        type: 'adjust',
        ...adjustSetting(operations),
      }
    : null)
}

/** What the preview of the edits needs, and its key, which is `NO_PREVIEW` when the image itself shows them. */
function planPreview(edits: PreviewEdits) {
  const steps = toPreviewSteps(edits.done)
  const tone = previewTone(edits)
  const redaction = previewRedaction(edits.done)
  const key = steps.length === 0 && !tone && !redaction
    ? NO_PREVIEW
    : JSON.stringify({ steps, tone: tone?.type ?? null, redaction })
  return { steps, tone, redaction, key }
}

/** Keeps the preview of the edits, which is on display while they need other pixels than the image. */
export class PreviewController {
  private readonly host: PreviewHost
  private readonly queue: PreviewQueue
  /** The edits of the preview last requested, and those of the pixels on display, `NO_PREVIEW` for the image itself. */
  private requestedKey = NO_PREVIEW
  private shownKey = NO_PREVIEW
  private preview: Preview | null = null

  constructor(host: PreviewHost) {
    this.host = host
    this.queue = new PreviewQueue({
      render: (steps, tone, redaction) => renderPreview(host.image()!, steps, tone, redaction, host.runner),
      ready: preview => this.receive(preview),
      failed: (cause) => {
        // The preview on display is not the one of the key, so the next request for it renders again
        this.requestedKey = NO_PREVIEW
        host.failed(cause)
      },
      tint: (tone) => {
        if (this.preview?.tint) {
          this.preview.tint(tone)
          host.repaint()
        }
      },
    })
  }

  /** The preview on display, or `null` while the image itself shows the edits. */
  get current(): LoadedImage | null {
    return this.preview
  }

  /** Whether a preview is on its way. */
  get pending(): boolean {
    return this.queue.pending
  }

  /** Whether the pixels on display are those of the edits. */
  isCurrent(): boolean {
    return !this.pending && this.shownKey === planPreview(this.host.edits()).key
  }

  /**
   * Makes the pixels on display match the edits. A change of tones of the same kind only repaints the preview.
   *
   * @returns Whether the preview stays, so nothing else than the rotation and the tones can have changed.
   */
  update(): boolean {
    const { steps, tone, redaction, key } = planPreview(this.host.edits())
    if (key === NO_PREVIEW) {
      this.clear()
      return false
    }
    if (key === this.requestedKey) {
      if (tone) {
        this.queue.scheduleTint(tone)
      }
      return true
    }
    this.requestedKey = key
    this.queue.request(steps, tone, redaction)
    return false
  }

  /** Goes back to the image, and forgets any preview on its way. */
  clear(): void {
    this.queue.forget()
    this.requestedKey = NO_PREVIEW
    this.show(null)
  }

  /** Releases the preview without a word to the viewer. */
  destroy(): void {
    this.queue.forget()
    this.preview?.release()
    this.preview = null
  }

  /** Shows a preview that arrived, with the tones of the ruler, which may have moved while it was on its way. */
  private receive(preview: Preview): void {
    this.show(preview)
    const latest = previewTone(this.host.edits())
    if (latest) {
      preview.tint?.(latest)
    }
    this.host.ready()
  }

  private show(preview: Preview | null): void {
    const before = this.preview ?? this.host.image()
    // A new preview starts with the latest tones, and no preview has none to paint
    this.queue.cancelTint()
    // The queue drops a preview that a later request replaced, so one that arrives is the one last requested
    this.shownKey = this.requestedKey
    this.preview?.release()
    this.preview = preview
    const after = preview ?? this.host.image()
    this.host.changed(before?.width === after?.width && before?.height === after?.height)
  }
}
