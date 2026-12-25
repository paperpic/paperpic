import type { Size } from '../processing/types'
import { createElement } from './dom'

/** The elements of the viewer around the bars: the image, the layers over it and the messages. */
export class Shell {
  readonly root = createElement('div', 'paperpic')
  readonly viewport = createElement('div', 'paperpic-viewport')
  readonly canvas = createElement('canvas', 'paperpic-canvas')
  readonly overlay = createElement('canvas', 'paperpic-overlay')
  /** The layer for the elements of an open tool. */
  readonly handles = createElement('div', 'paperpic-handles')
  /** The message on screen while the image loads or the changes apply, and on failure. Screen readers hear it too. */
  private readonly status = createElement('div', 'paperpic-status')
  /** What screen readers hear about the other changes, such as the zoom. It never shows, so it never hides the message. */
  private readonly announcer = createElement('div', 'paperpic-announcement')

  constructor() {
    this.viewport.tabIndex = 0
    this.viewport.setAttribute('role', 'group')
    this.overlay.setAttribute('aria-hidden', 'true')
    this.viewport.append(this.canvas, this.overlay, this.handles)
    this.status.setAttribute('role', 'status')
    this.announcer.setAttribute('role', 'status')
  }

  /** Puts the viewer in the page, with its bars. */
  mount(container: HTMLElement, toolbar: HTMLElement, editBar: HTMLElement): void {
    const stage = createElement('div', 'paperpic-stage')
    stage.append(this.viewport, toolbar, this.status, this.announcer)
    this.root.append(stage, editBar)
    container.append(this.root)
  }

  setLabel(label: string): void {
    this.viewport.setAttribute('aria-label', label)
  }

  /**
   * Names the image with `alt`. Without one, the image leaves the accessibility tree, as an `<img>` with an empty `alt`
   * does, because an image with no name breaks WCAG and the viewer around it already has a name.
   */
  describeImage(alt: string): void {
    if (alt.trim()) {
      this.canvas.setAttribute('role', 'img')
      this.canvas.setAttribute('aria-label', alt)
      this.canvas.removeAttribute('aria-hidden')
    }
    else {
      this.canvas.removeAttribute('role')
      this.canvas.removeAttribute('aria-label')
      this.canvas.setAttribute('aria-hidden', 'true')
    }
  }

  /** Shows a message over the image, or none with an empty text. */
  showMessage(text: string): void {
    this.status.textContent = text
    this.status.classList.toggle('paperpic-status-visible', text !== '')
  }

  /** Tells screen readers about a change that the focus alone does not show. The message on screen stays. */
  announce(text: string): void {
    this.announcer.textContent = text
  }

  /** Marks only the image. Around the messages, it could make screen readers hold them back until the work ends. */
  setBusy(busy: boolean): void {
    this.viewport.setAttribute('aria-busy', String(busy))
  }

  /** Whether a drag moves the image, which the cursor shows. */
  setPannable(pannable: boolean): void {
    this.viewport.classList.toggle('paperpic-viewport-pannable', pannable)
  }

  /** Whether a drag draws the selection of the open tool, which the cursor shows. */
  setDrawable(drawable: boolean): void {
    this.viewport.classList.toggle('paperpic-viewport-drawable', drawable)
  }

  /** Writes the state on the root. Its data attributes are public, so CSS can follow the state. */
  showState({ activeTool, mode, status }: { activeTool: string | null, mode: 'edit' | 'view', status: string }): void {
    this.root.classList.toggle('paperpic-editing', mode === 'edit')
    this.root.dataset.paperpicStatus = status
    this.root.dataset.paperpicMode = mode
    if (activeTool) {
      this.root.dataset.paperpicTool = activeTool
    }
    else {
      delete this.root.dataset.paperpicTool
    }
  }

  hasFocus(): boolean {
    return this.root.contains(document.activeElement)
  }

  viewportSize(): Size {
    return { width: this.viewport.clientWidth, height: this.viewport.clientHeight }
  }
}
