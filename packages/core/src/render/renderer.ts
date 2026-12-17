import type { Size } from '../processing/types'
import type { View } from '../state/view'
import { drawWatermark } from '../pipeline/watermark'
import { displayedSize } from '../state/view'
import { computeTransform } from './transform'

/** What one frame shows. */
export interface Scene {
  /** Paints over the image, in CSS pixels of the viewport. */
  drawOverlay?: (context: CanvasRenderingContext2D) => void
  image: CanvasImageSource
  imageSize: Size
  view: View
  viewport: Size
  /**
   * The text that the result will repeat over the image, or an empty string. It is laid out on the frame, the image as
   * the user sees it, so it stays level whatever the turn of the view.
   */
  watermark?: string
}

/** Paints scenes on a canvas and on the overlay above it. It decides nothing, and paints at most once per frame. */
export class Renderer {
  private readonly canvas: HTMLCanvasElement
  private readonly overlay: HTMLCanvasElement
  private readonly getScene: () => Scene | null
  private frame: number | null = null
  private pixelRatio = 1
  private viewport: Size = { width: 0, height: 0 }

  constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, getScene: () => Scene | null) {
    this.canvas = canvas
    this.overlay = overlay
    this.getScene = getScene
  }

  /**
   * Sizes the canvases in device pixels, so they stay sharp on high density screens. A new size clears them, so the
   * caller paints with `paintNow()` before the browser shows the frame.
   */
  resize(viewport: Size, pixelRatio: number): void {
    this.viewport = viewport
    this.pixelRatio = pixelRatio
    const width = Math.round(viewport.width * pixelRatio)
    const height = Math.round(viewport.height * pixelRatio)
    for (const canvas of [this.canvas, this.overlay]) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
    }
  }

  /**
   * Paints at once, and drops the paint scheduled for the next frame. A resize needs it: the observer of the size runs
   * after the frame callbacks, so a paint scheduled there would leave one frame blank.
   */
  paintNow(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame)
      this.frame = null
    }
    this.paint()
  }

  /** Schedules a paint for the next frame. Several calls in one frame paint once. */
  requestPaint(): void {
    this.frame ??= requestAnimationFrame(() => {
      this.frame = null
      this.paint()
    })
  }

  /** Cancels a pending paint. */
  destroy(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame)
      this.frame = null
    }
  }

  private paint(): void {
    const scene = this.getScene()
    this.paintImage(scene)
    this.paintOverlay(scene)
  }

  private paintImage(scene: Scene | null): void {
    const context = this.canvas.getContext('2d')
    if (!context) {
      return
    }
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, this.canvas.width, this.canvas.height)
    if (!scene) {
      return
    }
    const [a, b, c, d, e, f] = computeTransform(scene.view, scene.imageSize, this.viewport)
    const ratio = this.pixelRatio
    context.setTransform(a * ratio, b * ratio, c * ratio, d * ratio, e * ratio, f * ratio)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(scene.image, 0, 0, scene.imageSize.width, scene.imageSize.height)
    if (scene.watermark) {
      const { width, height } = scene.imageSize
      const frame = displayedSize(scene.imageSize, scene.view.rotation)
      context.save()
      // The repeats at the edges reach past the image, and the result ends there
      context.beginPath()
      context.rect(0, 0, width, height)
      context.clip()
      // From the image to the frame: the view turns the image clockwise around its center, so the text turns back
      context.translate(width / 2, height / 2)
      context.rotate(-scene.view.rotation * Math.PI / 180)
      context.translate(-frame.width / 2, -frame.height / 2)
      drawWatermark(context, frame, scene.watermark)
      context.restore()
    }
  }

  private paintOverlay(scene: Scene | null): void {
    const context = this.overlay.getContext('2d')
    if (!context) {
      return
    }
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, this.overlay.width, this.overlay.height)
    if (scene?.drawOverlay) {
      context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0)
      scene.drawOverlay(context)
    }
  }
}
