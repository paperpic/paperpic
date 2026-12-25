import type { Rotation } from '../processing/rotate'
import type { Size } from '../processing/types'
import type { Fit, View, ViewPoint } from './view'
import { createView, displayedSize, fitView, frameToViewport, overflows, panBy, resizeView, rotateView, setRotation, viewportToFrame, zoomLimits, zoomTo } from './view'

/** What the controller asks of the viewer. */
export interface ViewHost {
  /** Runs when the user or a method moves the view. `stateChanged` is `false` if only the position changed. */
  changed: (stateChanged: boolean) => void
  /** The size of the image on display, or `null` if there is none. */
  image: () => Size | null
  /** How far past its sides the image can go, so the part under the toolbar can come out from behind it. */
  sideMargin: () => number
}

const ZOOM_TOLERANCE = 0.001
/** How close to the edge of the viewer a point can be and still count as on screen. */
const REVEAL_MARGIN = 24

/** Keeps the view of the image on display: its zoom, its position and its rotation. */
export class ViewController {
  private readonly host: ViewHost
  private view: View = createView()
  /** The size of the viewer. A new one needs `adapt()`. */
  viewport: Size = { width: 0, height: 0 }

  constructor(host: ViewHost) {
    this.host = host
  }

  get current(): Readonly<View> {
    return this.view
  }

  /** Whether there is an image, and a size to show it in. */
  get ready(): boolean {
    return this.measuredImage() !== null
  }

  /** Starts over with the whole image, as a new one shows. `adapt()` then fits it. */
  reset(rotation: Rotation = 0): void {
    this.view = {
      ...createView(),
      rotation,
    }
  }

  /** Adapts the view to the image on display and to the size of the viewer. */
  adapt(): void {
    const image = this.measuredImage()
    if (image) {
      this.view = resizeView(this.view, image, this.viewport)
    }
  }

  /** Shows the rotation that the edits decide, which is no move of the user. */
  setRotation(rotation: Rotation): void {
    const image = this.measuredImage()
    if (image) {
      this.view = setRotation(this.view, rotation, image, this.viewport)
    }
  }

  /** Takes the rotation away, also in a viewer without a size. A new position needs `adapt()`. */
  clearRotation(): void {
    this.view = {
      ...this.view,
      rotation: 0,
      panX: 0,
      panY: 0,
    }
  }

  fit(fit: Fit): void {
    const image = this.measuredImage()
    if (image) {
      this.commit(fitView(this.view, fit, image, this.viewport))
    }
  }

  /** Turns the view a quarter turn. */
  turn(direction: 1 | -1): void {
    const image = this.measuredImage()
    if (image) {
      this.commit(rotateView(this.view, direction, image, this.viewport))
    }
  }

  /** Moves the image. Returns whether it moved, which an image that fits, or one at its edge, does not. */
  pan(deltaX: number, deltaY: number): boolean {
    const image = this.measuredImage()
    return image !== null && this.commit(panBy(this.view, deltaX, deltaY, image, this.viewport, this.host.sideMargin()))
  }

  /** Sets the zoom, and keeps a point in place, by default the center. */
  zoomTo(zoom: number, point: ViewPoint = { x: this.viewport.width / 2, y: this.viewport.height / 2 }): void {
    const image = this.measuredImage()
    if (image) {
      this.commit(zoomTo(this.view, zoom, point, image, this.viewport, this.host.sideMargin()))
    }
  }

  /** Goes from a fitted image to 100%, or to 200% if that is its fit, and back. */
  toggleZoom(point: ViewPoint): void {
    if (!this.view.fit) {
      this.fit('image')
      return
    }
    this.zoomTo(Math.abs(this.view.zoom - 1) < ZOOM_TOLERANCE
      ? 2
      : 1, point)
  }

  /** Whether the image overflows the viewer, so a drag moves it. */
  canPan(): boolean {
    const image = this.measuredImage()
    return image !== null && overflows(this.view, image, this.viewport)
  }

  /** Whether the zoom can go further in each direction. */
  canZoom(): { canZoomIn: boolean, canZoomOut: boolean } {
    const image = this.measuredImage()
    const limits = image && zoomLimits(image, this.viewport, this.view.rotation)
    return {
      canZoomIn: limits !== null && this.view.zoom < limits.max - ZOOM_TOLERANCE,
      canZoomOut: limits !== null && this.view.zoom > limits.min + ZOOM_TOLERANCE,
    }
  }

  /** The size of the frame: the image as the user sees it, turned. It needs an image on display. */
  frameSize(): Size {
    return displayedSize(this.host.image()!, this.view.rotation)
  }

  frameToViewport(point: ViewPoint): ViewPoint {
    return frameToViewport(this.view, this.host.image()!, this.viewport, point)
  }

  viewportToFrame(point: ViewPoint): ViewPoint {
    return viewportToFrame(this.view, this.host.image()!, this.viewport, point)
  }

  /** Moves the image, if it can, until a point of the frame is on screen. */
  reveal(point: ViewPoint): void {
    const { x, y } = this.frameToViewport(point)
    const distance = (position: number, size: number) => Math.max(0, REVEAL_MARGIN - position) - Math.max(0, position - size + REVEAL_MARGIN)
    this.pan(distance(x, this.viewport.width), distance(y, this.viewport.height))
  }

  /** The image on display, once the viewer has a size to show it in. A hidden container has none. */
  private measuredImage(): Size | null {
    return this.viewport.width > 0 && this.viewport.height > 0
      ? this.host.image()
      : null
  }

  /** Shows another view. Returns whether it differs from the one on display. */
  private commit(view: View): boolean {
    const { zoom, panX, panY, rotation, fit } = this.view
    const sameState = view.zoom === zoom && view.rotation === rotation && view.fit === fit
    if (sameState && view.panX === panX && view.panY === panY) {
      return false
    }
    this.view = view
    this.host.changed(!sameState)
    return true
  }
}
