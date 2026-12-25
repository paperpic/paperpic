import type { Drag } from '../input/gestures'
import type { Operation } from '../pipeline/operations'
import type { Point, Quad, Size } from '../processing/types'
import type { Magnifier } from '../render/magnifier'
import type { PaintSelection } from '../render/overlay'
import type { ViewPoint, ViewQuad } from '../state/view'
import type { PaperPicLabels, TextLabel } from '../ui/labels'
import type { ConstrainCorner } from './constraints'
import type { ToolHost, ToolSession } from './types'
import { localPoint, TAP_MOVEMENT } from '../input/gestures'
import { distance, mapQuad, rectangleCorners } from '../processing/geometry'
import { dimOutside } from '../render/overlay'
import { rectangleBetween } from './constraints'
import { placeMagnifier } from './magnifier'

const INITIAL_INSET = 0.1
/** How many times further an arrow key goes with Shift. */
const SHIFT_STEP = 10
/** How long the corners take to slide to a suggestion, in milliseconds. */
const SLIDE_TIME = 250
/** How far a corner can be from its start and still be there, in image pixels, because moves round through the zoom. */
const START_TOLERANCE = 0.01
const ARROW_DIRECTIONS: Record<string, ViewPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}
const CORNER_LABELS = [
  'cornerTopLeft',
  'cornerTopRight',
  'cornerBottomRight',
  'cornerBottomLeft',
] as const

/** Numbers the description of the handles, so each viewer of a page has its own id. */
let descriptions = 0

/** Where the corners start: inside the image, a little in from its edges. Nothing covers them, because the toolbar hides while editing. */
export function initialCorners(frame: Size): Quad {
  const left = frame.width * INITIAL_INSET
  const top = frame.height * INITIAL_INSET
  return rectangleCorners(left, top, frame.width - left, frame.height - top)
}

/** Converts corners in the frame to the viewport. */
export function cornersInViewport(host: ToolHost, corners: Quad): ViewQuad {
  return mapQuad(corners, point => host.frameToViewport(point))
}

/** Whether the user accepts movement on screen. */
function allowsMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: no-preference)').matches
}

/** The corners on their way from one place to another, where `progress` goes from 0 to 1. They slow down as they arrive. */
function cornersBetween(from: Quad, to: Quad, progress: number): Quad {
  const eased = 1 - (1 - progress) ** 3
  return mapQuad(from, ({ x, y }, index) => ({
    x: x + (to[index]!.x - x) * eased,
    y: y + (to[index]!.y - y) * eased,
  }))
}

/**
 * Something the user moves to change the corners: a corner itself, or another part of the selection, such as the
 * whole area or the handle that turns it.
 */
export interface Grip {
  /** Lays out an element that covers the area, from its corners in the viewport. A grip with it shows no dot. */
  cover?: (element: HTMLElement, corners: ViewQuad) => void
  /** What screen readers hear after it moves. By default, its name and its position in image pixels. */
  describe?: (corners: Quad, labels: PaperPicLabels) => string
  /** The label that describes its keys to screen readers. By default, the one of the corners. */
  keys?: TextLabel
  /** Its name, whose key its `data-paperpic-control` holds. */
  label: TextLabel
  /** Whether a finger that drags it shows the magnifier, which only a precise point needs. */
  magnifies?: boolean
  /** The corners once the grip goes to a point of the frame. */
  move: (corners: Quad, point: Point, frame: Size) => Quad
  /** The corners after an arrow key, where `step` is 1, or 10 with Shift. Without it, the grip moves as many screen pixels. */
  nudge?: (corners: Quad, direction: ViewPoint, step: number) => Quad
  /** Where it is, in the frame. */
  position: (corners: Quad, host: ToolHost) => Point
}

/** What a tool changes in the editor. */
interface CornerEditorOptions {
  /**
   * Whether a mouse that drags a corner shows the magnifier too, where a corner must land on the exact pixel. A mouse
   * hides nothing, so elsewhere the magnifier would only cover the image.
   */
  magnifyMouse?: boolean
  /**
   * Grips after the corners in the order of the focus, such as a handle outside the area. They lie above the corners,
   * unless their style puts them under, as it does with the sides of Crop.
   */
  over?: readonly Grip[]
  /** Paints the selection. By default, it dims what stays out of it. */
  paint?: PaintSelection
  /** Grips below the corners, such as an area that the corners must stay on top of. */
  under?: readonly Grip[]
}

/** The grip of each corner, which moves as the constraint allows. */
function cornerGrips(constrain: ConstrainCorner): Grip[] {
  return CORNER_LABELS.map((label, index) => ({
    label,
    magnifies: true,
    position: corners => corners[index]!,
    move: (corners, point, frame) => constrain(corners, index, point, frame),
  }))
}

/**
 * The handles of a selection: elements that take the focus and work with a pointer and with the keyboard. Each one is
 * a corner, or another grip that a tool adds, such as the whole area. A handle moves by dragging it, or by pressing it
 * and then tapping the new place, which needs no drag.
 */
export class CornerEditor {
  private readonly host: ToolHost
  private readonly paint: PaintSelection
  private readonly magnifyMouse: boolean
  private readonly grips: readonly Grip[]
  private readonly handles: HTMLButtonElement[]
  /** What the keys do, by the label that says it, which screen readers hear on each handle. The hint on screen speaks to a pointer. */
  private readonly descriptions = new Map<TextLabel, HTMLElement>()
  private readonly initial: Quad
  private corners: Quad
  /** The corners on screen, which are on their way to `corners` during a slide. */
  private shown: Quad
  /** Where the corners slide from, and when they started. */
  private slide: { from: Quad, start: number } | null = null
  private magnifier: Magnifier | null = null
  /** The handle that the next tap on the image moves. */
  private selected: number | null = null
  private active = true
  /** Whether the user has pressed a handle, moved one with the keyboard, or drawn the selection. */
  touched = false

  constructor(host: ToolHost, corners: Quad, constrain: ConstrainCorner, {
    magnifyMouse = false,
    over = [],
    paint = dimOutside,
    under = [],
  }: CornerEditorOptions = {}) {
    this.host = host
    this.initial = corners
    this.corners = corners
    this.shown = corners
    this.paint = paint
    this.magnifyMouse = magnifyMouse
    this.grips = [
      ...under,
      ...cornerGrips(constrain),
      ...over,
    ]
    this.handles = this.grips.map((grip, index) => this.createHandle(grip, index))
    host.layer.append(...this.descriptions.values(), ...this.handles)
    this.update()
  }

  /** The corners, in pixels of the frame. */
  get points(): Quad {
    return this.corners
  }

  /** Whether a corner is off the place where it started. */
  get moved(): boolean {
    return this.corners.some((corner, index) => distance(this.initial[index]!, corner) > START_TOLERANCE)
  }

  /**
   * Moves the corners to where they seem to go. They are there at once, and slide on screen unless the user prefers less
   * motion. The one with the focus stays in view. It does nothing once the user has touched a handle, because no corner
   * may slip away from a finger. Returns whether it moved them.
   */
  suggest(corners: Quad): boolean {
    if (this.touched) {
      return false
    }
    const from = this.corners
    this.setCorners(corners)
    const focused = this.focusedHandle()
    if (focused >= 0) {
      this.host.reveal(this.position(focused))
    }
    if (allowsMotion()) {
      this.shown = from
      this.slide = {
        from,
        start: performance.now(),
      }
      this.updateSliding()
      this.update()
    }
    return true
  }

  /** Takes the keyboard focus on the first corner, without scrolling the page or the viewer. */
  focus(): void {
    this.handles[this.grips.findIndex(grip => grip.label === CORNER_LABELS[0])]!.focus({ preventScroll: true })
  }

  update(): void {
    const corners = cornersInViewport(this.host, this.shown)
    this.handles.forEach((handle, index) => {
      const grip = this.grips[index]!
      if (grip.cover) {
        grip.cover(handle, corners)
        return
      }
      const { x, y } = this.host.frameToViewport(grip.position(this.shown, this.host))
      handle.style.left = `${x}px`
      handle.style.top = `${y}px`
    })
  }

  drawOverlay(context: CanvasRenderingContext2D): void {
    this.advanceSlide()
    const { width, height } = this.host.frameSize()
    const frame = rectangleCorners(0, 0, width, height)
    this.paint(context, cornersInViewport(this.host, frame), cornersInViewport(this.host, this.shown))
    if (this.magnifier) {
      this.host.paintMagnifier(context, this.magnifier)
    }
  }

  /** Moves the selected handle to a point of the viewport. Returns whether a handle was selected. */
  place(point: ViewPoint): boolean {
    const index = this.selected
    if (index === null) {
      return false
    }
    this.select(null)
    this.move(index, this.host.viewportToFrame(point))
    this.settle(index)
    return true
  }

  /**
   * Draws the selection anew, as a level rectangle from a point of the viewport. Only while the user has not touched a
   * handle: after that, a drag on the image pans it, so it never throws away a placed selection.
   */
  draw(point: ViewPoint): Drag | null {
    if (this.touched) {
      return null
    }
    const before = this.corners
    const from = this.host.viewportToFrame(point)
    return {
      move: to => this.setCorners(rectangleBetween(from, this.host.viewportToFrame(to), this.host.frameSize())),
      cancel: () => this.setCorners(before),
      end: () => {
        // The tool may have closed under the pointer, with Esc
        if (this.active) {
          this.touched = true
          this.settle(this.areaIndex())
        }
      },
    }
  }

  /**
   * Selects the area if it covers a point of the viewport. Until the user touches a handle, a press on the area goes to
   * the image, where a drag draws, so a tap on it comes back here. Returns whether it selected it.
   */
  selectArea(point: ViewPoint): boolean {
    const { x, y } = this.host.viewportToFrame(point)
    const [{ x: left, y: top }, , { x: right, y: bottom }] = this.corners
    if (this.touched || x < left || x > right || y < top || y > bottom) {
      return false
    }
    this.select(this.areaIndex())
    return true
  }

  /** Where zoom keeps its place: the selected handle, or else the focused one, in the viewport. `null` for neither. */
  anchor(): ViewPoint | null {
    const focused = this.focusedHandle()
    const index = this.selected ?? (focused >= 0
      ? focused
      : null)
    return index === null
      ? null
      : this.host.frameToViewport(this.position(index))
  }

  /** Lets go of the selected handle. Returns whether a handle was selected. */
  deselect(): boolean {
    const wasSelected = this.selected !== null
    this.select(null)
    return wasSelected
  }

  deactivate(): void {
    this.active = false
    this.select(null)
    for (const handle of this.handles) {
      handle.remove()
    }
    for (const description of this.descriptions.values()) {
      description.remove()
    }
  }

  /** The index of the grip that covers the whole area. */
  private areaIndex(): number {
    return this.grips.findIndex(grip => grip.cover)
  }

  /** The index of the handle with the keyboard focus, or -1. */
  private focusedHandle(): number {
    return this.handles.findIndex(handle => handle === document.activeElement)
  }

  private position(index: number): Point {
    return this.grips[index]!.position(this.corners, this.host)
  }

  /** Selects a handle, or none with `null`, and tells the user what to do next. */
  private select(index: number | null): void {
    if (index === this.selected) {
      return
    }
    this.selected = index
    this.handles.forEach((handle, position) => handle.setAttribute('aria-pressed', String(position === index)))
    if (index === null) {
      this.host.setHint(null)
      return
    }
    this.touched = true
    const labels = this.host.labels()
    const text = labels.cornerSelected(labels[this.grips[index]!.label])
    this.host.setHint(text)
    this.host.announce(text)
  }

  private move(index: number, point: Point): void {
    this.setCorners(this.grips[index]!.move(this.corners, point, this.host.frameSize()))
  }

  private setCorners(corners: Quad): void {
    this.corners = corners
    this.endSlide()
    this.update()
    this.host.requestPaint()
  }

  /** Takes the corners on screen further, once per paint, so their handles and their lines move in the same frame. */
  private advanceSlide(): void {
    if (!this.slide) {
      return
    }
    const progress = (performance.now() - this.slide.start) / SLIDE_TIME
    if (progress < 1) {
      this.shown = cornersBetween(this.slide.from, this.corners, progress)
      this.host.requestPaint()
    }
    else {
      this.endSlide()
    }
    this.update()
  }

  private endSlide(): void {
    this.slide = null
    this.shown = this.corners
    this.updateSliding()
  }

  /** Leaves the handles out of reach of a pointer during a slide, so none slips away from a finger. */
  private updateSliding(): void {
    for (const handle of this.handles) {
      handle.classList.toggle('paperpic-handle-sliding', this.slide !== null)
    }
  }

  /** Ends a move of a handle, once it stays. A drag ends when it is let go, so the small shake of a tap reports nothing. */
  private settle(index: number): void {
    this.host.selectionMoved()
    const grip = this.grips[index]!
    const labels = this.host.labels()
    const { x, y } = this.position(index)
    this.host.announce(grip.describe
      ? grip.describe(this.corners, labels)
      : labels.cornerMoved(labels[grip.label], Math.round(x), Math.round(y)))
  }

  private createHandle(grip: Grip, index: number): HTMLButtonElement {
    const handle = document.createElement('button')
    handle.type = 'button'
    handle.className = grip.cover
      ? 'paperpic-area'
      : 'paperpic-handle'
    handle.dataset.paperpicControl = grip.label
    handle.setAttribute('aria-label', this.host.labels()[grip.label])
    handle.setAttribute('aria-pressed', 'false')
    handle.setAttribute('aria-describedby', this.describeKeys(grip.keys ?? 'cornerKeys').id)
    handle.addEventListener('focus', () => this.host.reveal(this.position(index)))
    this.attachPointer(handle, grip, index)
    this.attachKeyboard(handle, grip, index)
    return handle
  }

  /** The description of what the keys do, which the handles that move with the same keys share. */
  private describeKeys(label: TextLabel): HTMLElement {
    let description = this.descriptions.get(label)
    if (!description) {
      description = document.createElement('span')
      description.id = `paperpic-handle-keys-${++descriptions}`
      description.hidden = true
      description.textContent = this.host.labels()[label]
      this.descriptions.set(label, description)
    }
    return description
  }

  /** Lets a pointer drag a handle, or select it with a tap. */
  private attachPointer(handle: HTMLButtonElement, grip: Grip, index: number): void {
    let grab: ViewPoint | null = null
    let last: ViewPoint = { x: 0, y: 0 }
    let before: Quad = this.corners
    let travelled = 0
    // Whether a pointer tapped this handle. The click that ends a drag must not select the handle, and neither must
    // the click of a tap on the image, which lands on this handle once the tap has moved it there
    let tapped = false

    handle.addEventListener('pointerdown', (event) => {
      if (grip.cover && !this.touched) {
        // The area still lets a drag on the image draw over it
        return
      }
      // A handle keeps its own drag: the gestures on the viewer would pan the image
      event.stopPropagation()
      this.touched = true
      handle.setPointerCapture(event.pointerId)
      const { x, y } = this.host.frameToViewport(this.position(index))
      const point = localPoint(this.host.layer, event)
      grab = { x: point.x - x, y: point.y - y }
      last = point
      before = this.corners
      travelled = 0
      tapped = false
      // A finger hides the corner at once. A mouse, where it shows the magnifier, waits for a drag, so a click that
      // selects the handle shows nothing
      if (event.pointerType !== 'mouse') {
        // The other handles would cover the magnifier
        this.setOthersHidden(handle, true)
        this.showMagnifier(handle, index, point)
      }
    })

    handle.addEventListener('pointermove', (event) => {
      if (!grab) {
        return
      }
      const point = localPoint(this.host.layer, event)
      travelled += distance(last, point)
      last = point
      this.move(index, this.host.viewportToFrame({ x: point.x - grab.x, y: point.y - grab.y }))
      if (event.pointerType !== 'mouse' || (this.magnifyMouse && travelled >= TAP_MOVEMENT)) {
        this.showMagnifier(handle, index, point)
      }
    })

    const release = (event: PointerEvent) => {
      if (!grab) {
        return
      }
      grab = null
      this.magnifier = null
      this.setOthersHidden(handle, false)
      if (travelled < TAP_MOVEMENT) {
        // A tap selects the handle, so the small shake of a finger must not move it
        tapped = event.type === 'pointerup'
        this.setCorners(before)
      }
      else {
        this.select(null)
        this.settle(index)
      }
      this.host.requestPaint()
    }
    handle.addEventListener('pointerup', release)
    handle.addEventListener('pointercancel', release)

    // The keyboard and screen readers click with a `detail` of 0, and pointers with the number of clicks
    handle.addEventListener('click', (event) => {
      const fromPointer = event.detail > 0
      if (fromPointer && !tapped) {
        return
      }
      tapped = false
      this.select(this.selected === index
        ? null
        : index)
    })
  }

  /** Lets the arrow keys move a handle. */
  private attachKeyboard(handle: HTMLButtonElement, grip: Grip, index: number): void {
    handle.addEventListener('keydown', (event) => {
      const direction = ARROW_DIRECTIONS[event.key]
      if (!direction) {
        return
      }
      // The arrow keys move the handle here, instead of panning the image
      event.preventDefault()
      event.stopPropagation()
      this.touched = true
      const step = event.shiftKey ? SHIFT_STEP : 1
      if (grip.nudge) {
        this.setCorners(grip.nudge(this.corners, direction, step))
      }
      else {
        const { x, y } = this.host.frameToViewport(this.position(index))
        this.move(index, this.host.viewportToFrame({ x: x + direction.x * step, y: y + direction.y * step }))
      }
      this.host.reveal(this.position(index))
      this.settle(index)
    })
  }

  private setOthersHidden(handle: HTMLButtonElement, hidden: boolean): void {
    for (const other of this.handles) {
      other.hidden = hidden && other !== handle
    }
  }

  private showMagnifier(handle: HTMLButtonElement, index: number, finger: ViewPoint): void {
    if (!this.grips[index]!.magnifies) {
      return
    }
    this.setOthersHidden(handle, true)
    const { width, height } = this.host.layer.getBoundingClientRect()
    this.magnifier = placeMagnifier(this.position(index), finger, { width, height })
    this.host.requestPaint()
  }
}

/**
 * The session of a tool that edits corners. Crop, Straighten and Redact differ only in how they constrain and paint the
 * corners, which goes to the editor, and in the edit that their corners mean, which `confirm` returns. Straighten also
 * says when it can.
 */
export function cornerSession(editor: CornerEditor, confirm: () => Operation | null): ToolSession {
  return {
    anchor: () => editor.anchor(),
    focus: () => editor.focus(),
    update: () => editor.update(),
    drawOverlay: context => editor.drawOverlay(context),
    deactivate: () => editor.deactivate(),
    tap: point => editor.place(point),
    escape: () => editor.deselect(),
    confirm,
  }
}
