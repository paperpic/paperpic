import type { Listener, PaperPicEvents, PaperPicState } from './events'
import type { Gestures } from './input/gestures'
import type { KeyCommand } from './input/keyboard'
import type { OptionName, PaperPicOptions, ResolvedOptions } from './options'
import type { LoadedImage, PaperPicSource } from './pipeline/load-image'
import type { FinishMode, Operation } from './pipeline/operations'
import type { PreviewEdits } from './pipeline/preview-controller'
import type { PaperSize } from './processing/paper'
import type { RedactColor } from './processing/redact'
import type { Rotation } from './processing/rotate'
import type { Scene } from './render/renderer'
import type { History } from './state/history'
import type { Fit, ViewPoint } from './state/view'
import type { PanelDraft, PanelId, PanelSettings, Tool, ToolContext, ToolHost, ToolId, ToolSession } from './tools/types'
import type { PaperPicLabels } from './ui/labels'
import { asError, Emitter } from './events'
import { attachGestures } from './input/gestures'
import { keyToCommand } from './input/keyboard'
import { DEFAULT_OPTIONS, mergeOptions, OPTION_NAMES, sameOption, validateOptions } from './options'
import { findDocument } from './pipeline/detection'
import { downloadName, saveFile } from './pipeline/download'
import { exportImage } from './pipeline/export'
import { loadImage } from './pipeline/load-image'
import { toPipelineSteps, trailingRotation, watermarkSetting } from './pipeline/operations'
import { photoFrame } from './pipeline/photo-frame'
import { PreviewController } from './pipeline/preview-controller'
import { PipelineRunner } from './pipeline/runner'
import { isShapeStep } from './pipeline/steps'
import { PAPER_SIZES } from './processing/paper'
import { REDACT_COLORS } from './processing/redact'
import { assertOneOf } from './processing/validation'
import { paintMagnifier } from './render/magnifier'
import { Renderer } from './render/renderer'
import { addToHistory, createHistory, redoHistory, undoHistory } from './state/history'
import { ViewController } from './state/view-controller'
import { TOOLS } from './tools'
import { changeDraft, checkSetting, confirmDraft, draftTones, isPanelId, openDraft, settingEdit, shownSetting } from './tools/panels'
import { EditBar } from './ui/edit-bar'
import { DEFAULT_ICONS } from './ui/icons'
import { DEFAULT_LABELS } from './ui/labels'
import { Shell } from './ui/shell'
import { warnWithoutStyles } from './ui/styles-check'
import { Toolbar } from './ui/toolbar'
import { watchSize } from './ui/watch-size'

const ZOOM_STEP = 1.25
const TOOLBAR_GAP = 16
const NO_RESULT = JSON.stringify({ steps: [], watermark: '' })

/**
 * A document scanner and image viewer. It fills its container, which needs a height. Import the stylesheet once, from
 * `@paperpic/core/style.css`.
 *
 * @example
 * import { PaperPic } from '@paperpic/core'
 * import '@paperpic/core/style.css'
 *
 * const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'A receipt' })
 * pic.on('apply', ({ blob }) => upload(blob))
 */
export class PaperPic {
  private readonly shell = new Shell()
  private readonly toolbar: Toolbar
  private readonly editBar: EditBar
  private readonly renderer: Renderer
  private readonly gestures: Gestures
  private readonly runner = new PipelineRunner()
  private readonly events = new Emitter()
  private readonly cleanups: (() => void)[] = []

  private options: ResolvedOptions = { ...DEFAULT_OPTIONS }
  private labels: PaperPicLabels = DEFAULT_LABELS
  private source: PaperPicSource | undefined
  private image: LoadedImage | null = null
  /** What a download saves: the source, or the result of the last Apply. */
  private saved: { source: PaperPicSource, url: string | null } | null = null
  /** What the edits look like, while they need other pixels than the image. */
  private readonly preview = new PreviewController({
    image: () => this.image,
    edits: () => this.previewEdits(),
    runner: this.runner,
    changed: sameSize => this.previewChanged(sameSize),
    ready: () => {
      if (this.mode === 'edit') {
        this.emitChange()
      }
    },
    failed: cause => this.previewFailed(cause),
    repaint: () => this.renderer.requestPaint(),
  })

  /** The open tool with a selection of its own, such as Crop. */
  private session: { handle: ToolSession, tool: Tool } | null = null
  /** What the open tool asks instead of its usual hint, such as the next step after pressing a corner. */
  private hintOverride: string | null = null
  /** The open Adjust, Clean up or Watermark. */
  private draft: PanelDraft | null = null
  /** The paper size of the open Straighten. It starts over each time, because a size left behind would distort the next photo. */
  private paperSize: PaperSize = 'auto'
  /** Whether Done was available on the last refresh, so a moved corner only reports a change of it. */
  private couldConfirm = false
  /** The color of Redact, which stays for the next area. */
  private redactColor: RedactColor = 'black'
  private loadStatus: PaperPicState['status'] = 'empty'
  private loadId = 0
  /** Changes when an edit ends without a trace, so an Apply that finishes afterwards knows that its edit is gone. */
  private editId = 0
  private readonly view = new ViewController({
    image: () => this.shownImage(),
    sideMargin: () => this.toolbarClearance(),
    changed: (stateChanged) => {
      this.refreshView()
      // The state does not hold the position of the image, so a pan would report the same state on every move of the pointer
      if (stateChanged) {
        this.emitChange()
      }
    },
  })

  private mode: PaperPicState['mode'] = 'view'
  private history: History<Operation> = createHistory()
  /**
   * With `keepHistory`, the last Apply: its edits, which Cancel goes back to, the key of what they make, which tells
   * whether there is something new to apply, and its result, which the view mode shows. `null` until an Apply, and again once
   * the history ends.
   */
  private applied: { edits: string, history: History<Operation>, result: LoadedImage } | null = null
  private busy = false
  /** What failed in the edit open, which the message on screen names until the next edit. */
  private failure: 'apply' | 'preview' | null = null
  private destroyed = false
  /**
   * Read once after each change of the interface, and kept during a pan, because reading it on every move would make
   * the browser lay out the page each time. `null` until the next read.
   */
  private toolbarWidth: number | null = null

  /**
   * @param container The element to fill. It needs a height, or the viewer stays at its minimum height.
   * @throws {TypeError} If `container` is not an element. Create the instance once the element exists, such as on mount.
   * @throws {RangeError} If an option is out of its range, such as a `softness` of 2.
   *
   * @example
   * const pic = new PaperPic(container, {
   *   src: file, // a URL from the same origin, or a File the user picked
   *   alt: 'An invoice',
   *   aspectRatio: 210 / 297,
   *   output: { type: 'image/jpeg', quality: 0.9 },
   * })
   */
  constructor(container: HTMLElement, options: PaperPicOptions = {}) {
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('PaperPic needs an HTML element as its container. Create the instance once the element exists, such as on mount.')
    }
    // Before anything reaches the page, so a wrong option leaves nothing behind
    validateOptions(options)

    this.toolbar = new Toolbar(
      {
        edit: () => this.edit(),
        zoomIn: () => this.stepZoom(ZOOM_STEP),
        zoomOut: () => this.stepZoom(1 / ZOOM_STEP),
        fit: fit => this.fit(fit),
        rotate: direction => this.rotate(direction),
        download: () => this.download(),
      },
      this.labels,
    )

    const toolContext: ToolContext = {
      addOperation: operation => this.addOperation(operation),
      openTool: id => this.openTool(id),
    }
    this.editBar = new EditBar(
      {
        cancel: () => this.cancel(),
        undo: () => this.undo(),
        redo: () => this.redo(),
        apply: () => this.apply(),
        runTool: run => run(toolContext),
        confirmTool: () => this.confirmTool(),
        cancelTool: () => this.cancelTool(),
        zoomIn: () => this.stepZoom(ZOOM_STEP, true),
        zoomOut: () => this.stepZoom(1 / ZOOM_STEP, true),
        setFinish: (setting, released) => {
          this.setFinish(setting)
          if (released && setting.sensitivity !== undefined) {
            this.announce(this.labels.finishLevel(Math.round(setting.sensitivity * 100)))
          }
        },
        setPaper: size => this.setPaper({ size }),
        setRedaction: color => this.setRedaction({ color }),
        setWatermark: text => this.setWatermark({ text }),
        setAdjustment: (name, value, released) => {
          this.setAdjustments({ [name]: value })
          if (released) {
            this.announce(this.labels.adjustmentLevel(this.labels[name], Math.round(value * 100)))
          }
        },
      },
      TOOLS,
      this.labels,
    )

    this.shell.mount(container, this.toolbar.element, this.editBar.element)
    const { root, viewport } = this.shell

    this.renderer = new Renderer(this.shell.canvas, this.shell.overlay, () => this.scene())

    this.gestures = attachGestures(viewport, {
      onDrag: point => this.session?.handle.drag?.(point) ?? null,
      onPan: (deltaX, deltaY) => this.view.pan(deltaX, deltaY),
      onZoom: (factor, point) => this.view.zoomTo(this.view.current.zoom * factor, point),
      onTap: point => this.session?.handle.tap?.(point) ?? false,
      onDoubleTap: point => this.view.toggleZoom(point),
    })
    this.cleanups.push(this.gestures.detach)

    const onKeyDown = (event: KeyboardEvent) => {
      const command = keyToCommand(event)
      if (command && this.runKey(command, event.target)) {
        event.preventDefault()
      }
    }
    root.addEventListener('keydown', onKeyDown)
    this.cleanups.push(() => root.removeEventListener('keydown', onKeyDown))

    // The menu of the browser would save the canvas, which holds the view on screen instead of the image
    const onContextMenu = (event: Event) => event.preventDefault()
    viewport.addEventListener('contextmenu', onContextMenu)
    this.cleanups.push(() => viewport.removeEventListener('contextmenu', onContextMenu))

    // The first resize comes once the browser has laid the viewer out, so the stylesheet has had its chance to apply
    let stylesChecked = false
    this.cleanups.push(watchSize(viewport, () => {
      if (!stylesChecked) {
        stylesChecked = true
        warnWithoutStyles(root)
      }
      this.measure()
    }))

    this.changeOptions(options, true)
    this.measure()
  }

  /**
   * Changes only the options you pass, and `undefined` brings one back to its default. It does not emit `change`, so
   * two-way bindings do not loop.
   *
   * @throws {RangeError} If an option is out of its range, such as a `softness` of 2. No option changes then.
   *
   * @example
   * pic.setOptions({ editable: false })
   */
  setOptions(options: PaperPicOptions): void {
    this.changeOptions(options, false)
  }

  /**
   * Applies the options that changed. Options with the same values change nothing, so a wrapper can pass them all on
   * every render, and a message on screen stays. The constructor passes `initial` to set everything up.
   */
  private changeOptions(options: PaperPicOptions, initial: boolean): void {
    if (this.destroyed) {
      return
    }
    validateOptions(options)
    const previous = this.options
    const next = mergeOptions(previous, options)
    const changed = (name: OptionName) => initial || !sameOption(previous[name], next[name])
    const reload = 'src' in options && options.src !== this.source
    if (!reload && !OPTION_NAMES.some(changed)) {
      return
    }
    const wasEditable = previous.editable
    this.options = next

    if (changed('wheelZoom')) {
      this.gestures.setWheelZoom(next.wheelZoom)
    }
    if (changed('labels')) {
      this.labels = {
        ...DEFAULT_LABELS,
        ...next.labels,
      }
      this.toolbar.setLabels(this.labels)
      this.editBar.setLabels(this.labels)
      this.shell.setLabel(this.labels.viewer)
    }
    if (changed('icons')) {
      // An icon that keeps its markup is not parsed again, so new icons with some of the same markup are cheap
      const icons = {
        ...DEFAULT_ICONS,
        ...next.icons,
      }
      this.toolbar.setIcons(icons)
      this.editBar.setIcons(icons)
    }
    if (changed('tools')) {
      this.editBar.setTools(next.tools)
    }
    if (changed('alt')) {
      this.shell.describeImage(next.alt)
    }

    // A read-only viewer has no use for the history, and an app that turns it off wants the source gone. An Apply
    // that runs ends the history itself when it is done, so its result is not lost, and if it fails, the history ends
    // with the edit it leaves open
    if (next.editable !== wasEditable || (this.applied && previous.keepHistory && !next.keepHistory && !this.busy)) {
      this.endHistory()
      if (this.view.current.rotation !== 0) {
        this.view.clearRotation()
        this.applyViewport()
      }
    }

    if ('src' in options && options.src !== this.source) {
      this.load(options.src)
    }
    this.showStatus()
    this.refresh()
  }

  /** Returns what the viewer is showing. */
  getState(): PaperPicState {
    const shown = this.shownImage()
    return {
      status: this.loadStatus,
      mode: this.mode,
      image: shown && { width: shown.width, height: shown.height },
      zoom: this.view.current.zoom,
      fit: this.view.current.fit,
      hint: this.hint(),
      rotation: this.view.current.rotation,
      canUndo: this.mode === 'edit' && this.history.done.length > 0,
      canRedo: this.mode === 'edit' && this.history.undone.length > 0,
      canApply: this.hasChanges(),
      canConfirm: this.canConfirm(),
      busy: this.busy,
      activeTool: this.openToolId(),
      finish: this.setting('finish'),
      adjustments: this.setting('adjust'),
      paper: { size: this.paperSize },
      redaction: { color: this.redactColor },
      watermark: this.setting('watermark'),
    }
  }

  /**
   * Listens to an event.
   *
   * @returns The function that stops listening.
   *
   * @example
   * const off = pic.on('apply', async ({ blob }) => {
   *   const body = new FormData()
   *   body.append('image', blob)
   *   await fetch('/api/documents', { method: 'POST', body })
   * })
   * off()
   */
  on<Name extends keyof PaperPicEvents>(name: Name, listener: Listener<Name>): () => void {
    return this.events.on(name, listener)
  }

  /** Zooms in one step, around the center of the viewer. */
  zoomIn(): void {
    this.stepZoom(ZOOM_STEP)
  }

  /** Zooms out one step, around the center of the viewer. */
  zoomOut(): void {
    this.stepZoom(1 / ZOOM_STEP)
  }

  /**
   * Sets the zoom, where 1 shows one image pixel per screen pixel. A value out of range is clamped.
   *
   * @param zoom Screen pixels per image pixel.
   * @param point The position to keep in place, relative to the viewer. By default, its center.
   * @throws {RangeError} If `zoom` is `NaN`, or if a coordinate of `point` is not a finite number. The view does not change then.
   */
  zoomTo(zoom: number, point?: ViewPoint): void {
    // A zoom out of range is clamped, but NaN has no place in the range, and the image would vanish until a fit
    if (Number.isNaN(zoom)) {
      throw new RangeError(`zoom must be a number of screen pixels per image pixel, such as 1 for 100%, got ${zoom}`)
    }
    if (point && !(Number.isFinite(point.x) && Number.isFinite(point.y))) {
      throw new RangeError(`point must have a finite x and y, in CSS pixels from the top left corner of the viewer, got ${point.x}, ${point.y}`)
    }
    this.view.zoomTo(zoom, point)
  }

  /** Fits the whole image, its width or its height to the viewer. */
  fit(fit: Fit): void {
    this.view.fit(fit)
  }

  /**
   * Turns the image a quarter turn. While editing, it is an edit that `apply()` makes permanent.
   * In a read-only viewer, it only changes the display. Outside those two cases, it does nothing.
   *
   * @param direction 1 for clockwise, -1 for counterclockwise.
   */
  rotate(direction: 1 | -1 = 1): void {
    if (this.openToolId()) {
      return
    }
    if (this.mode === 'edit') {
      this.addOperation({ type: 'rotate', direction })
      return
    }
    if (!this.options.editable) {
      this.view.turn(direction)
    }
  }

  /**
   * Mirrors the image left to right, as it is on display. It is an edit that `apply()` makes permanent, and a vertical flip
   * is a flip and a half turn. It does nothing outside the edit mode, or while a tool is open.
   */
  flip(): void {
    this.addOperation({ type: 'flip' })
  }

  /**
   * Starts editing. After an Apply, it goes on with the edits of that Apply, unless `keepHistory` is `false`.
   * It does nothing if the image is not ready or cannot be edited.
   */
  edit(): void {
    if (this.mode === 'edit' || !this.options.editable || this.loadStatus !== 'ready') {
      return
    }
    const hadFocus = this.shell.hasFocus()
    this.mode = 'edit'
    if (this.applied) {
      // The view showed the result, and the edits go on over the source. The preview is usually ready by now
      this.updatePreview()
      this.resetView()
    }
    else {
      this.refresh()
    }
    this.showStatus()
    this.announce(this.labels.editing)
    if (hadFocus && this.options.toolbar) {
      this.editBar.focus()
    }
    this.emitChange()
  }

  /** Undoes the last edit. */
  undo(): void {
    if (this.canEdit() && this.history.done.length > 0) {
      this.setHistory(undoHistory(this.history))
    }
  }

  /** Brings back the last edit undone. */
  redo(): void {
    if (this.canEdit() && this.history.undone.length > 0) {
      this.setHistory(redoHistory(this.history))
    }
  }

  /**
   * Opens a tool: `crop`, `perspective` or `redact`, with their corners, or `adjust`, `finish` or `watermark`, with their
   * panel. It stays open until `confirmTool()` or `cancelTool()`. Opening `finish` from the original chooses black and
   * white, so the preview shows what it does. Opening `watermark` without a watermark proposes the `watermark` option. Opening `perspective` looks for the document, and places the corners on it if it finds one.
   * It does nothing outside the edit mode, while another tool is open, or for Crop, Straighten and Redact while a preview is on its way.
   *
   * @example
   * pic.edit()
   * pic.openTool('crop')
   */
  openTool(id: ToolId): void {
    const tool = TOOLS.find(candidate => candidate.id === id)
    if (!this.canEdit() || !tool) {
      return
    }
    const hadFocus = this.shell.hasFocus()
    if (isPanelId(id)) {
      this.draft = openDraft(id, this.history.done, this.options)
    }
    else if (tool.activate && this.canOpenFrameTool()) {
      this.session = {
        tool,
        handle: tool.activate(this.toolHost()),
      }
    }
    if (!this.openToolId()) {
      return
    }
    this.editBar.setActiveTool(tool)
    this.updatePreview()
    this.refresh()
    if (hadFocus) {
      if (this.session) {
        this.session.handle.focus()
      }
      else if (this.options.toolbar) {
        this.editBar.focusPanel()
      }
    }
    this.emitChange()
  }

  /**
   * Closes the open tool and adds what it chose to the edits: a selection, or the settings of Adjust, Clean up or Watermark.
   * In Straighten it does nothing until the document is found or a corner moves, which `getState().canConfirm` reports.
   */
  confirmTool(): void {
    if (!this.openToolId()) {
      return
    }
    if (!this.canConfirm()) {
      // Enter on a corner would end in silence for screen readers
      this.announce(this.hint() ?? '')
      return
    }
    const operation = this.session
      ? this.session.handle.confirm()
      : this.draft && confirmDraft(this.draft, this.history.done, this.options)
    this.closeTool(() => {
      if (operation) {
        this.addOperation(operation)
      }
      else {
        this.updatePreview()
        this.refresh()
        this.emitChange()
      }
    })
  }

  /** Closes the open tool without adding anything to the edits. */
  cancelTool(): void {
    if (this.openToolId()) {
      this.closeTool()
      this.updatePreview()
      this.refresh()
      this.emitChange()
    }
  }

  /**
   * Chooses the finish of the image, `'original'`, `'gray'` or `'mono'` for black and white, or changes the
   * sensitivity of black and white, from 0 to 1. It always runs after the other edits.
   * While Clean up is open, it changes what Clean up shows, which `confirmTool()` keeps as one edit.
   * It does nothing outside the edit mode, or while another tool is open.
   *
   * @throws {RangeError} If `mode` is not a finish, or `sensitivity` is not between 0 and 1.
   *
   * @example
   * pic.edit()
   * pic.setFinish({ mode: 'mono', sensitivity: 0.7 })
   */
  setFinish(setting: { mode?: FinishMode, sensitivity?: number }): void {
    this.changeSetting('finish', setting)
  }

  /**
   * Changes the brightness or the contrast, each from -1 to 1, where 0 leaves the image as it is. They run after the other edits.
   * While Adjust is open, it changes what Adjust shows, which `confirmTool()` keeps as one edit.
   * It does nothing outside the edit mode, while another tool is open, or in black and white, which has tones of its own.
   *
   * @throws {RangeError} If a value is not between -1 and 1.
   */
  setAdjustments(setting: { brightness?: number, contrast?: number }): void {
    this.changeSetting('adjust', setting)
  }

  /**
   * Sets the text that the watermark repeats over the whole image, such as what a copy is for, or removes the
   * watermark with an empty string. It always covers the result of the other edits. Spaces at the ends of the text do
   * not count, and a line break becomes a space. While Watermark is open, it changes the text of its field, which
   * `confirmTool()` keeps as one edit. It does nothing outside the edit mode, while another tool is open or while Apply
   * runs.
   *
   * @throws {RangeError} If `text` is not a text of up to 100 characters.
   *
   * @example
   * pic.edit()
   * pic.setWatermark({ text: 'Only for the lease of 5 Main Street' })
   */
  setWatermark(setting: { text?: string }): void {
    this.changeSetting('watermark', setting)
  }

  /**
   * Chooses the paper that the open Straighten gives its result the proportions of: `'a4'`, `'letter'`, `'card'` for an
   * ID or a bank card, or `'auto'`, the default, which takes `aspectRatio` or else an estimate. The paper stands or
   * lies as the corners do. It does nothing while Straighten is not open, which starts in `'auto'` each time.
   *
   * @throws {RangeError} If `size` is not a paper size.
   *
   * @example
   * pic.edit()
   * pic.openTool('perspective')
   * pic.setPaper({ size: 'a4' })
   */
  setPaper({ size }: { size?: PaperSize }): void {
    assertOneOf('size', size, PAPER_SIZES)
    if (size === undefined || size === this.paperSize || this.openToolId() !== 'perspective') {
      return
    }
    this.paperSize = size
    this.refresh()
    this.emitChange()
  }

  /**
   * Chooses the color that Redact covers with, `'black'` or `'white'`. While Redact is open, it changes the area it
   * shows, which `confirmTool()` keeps. Otherwise it is the color of the next area. Black is the default.
   *
   * @throws {RangeError} If `color` is not `'black'` or `'white'`.
   *
   * @example
   * pic.edit()
   * pic.openTool('redact')
   * pic.setRedaction({ color: 'white' })
   * pic.confirmTool()
   */
  setRedaction({ color }: { color?: RedactColor }): void {
    assertOneOf('color', color, REDACT_COLORS)
    if (color === undefined || color === this.redactColor) {
      return
    }
    this.redactColor = color
    this.renderer.requestPaint()
    this.refresh()
    this.emitChange()
  }

  /**
   * Discards the edits since the last Apply, or all of them before the first one, and goes back to viewing. It does not
   * ask: the built-in Cancel button does that.
   */
  cancel(): void {
    if (this.mode === 'edit' && !this.busy) {
      const hadFocus = this.shell.hasFocus()
      if (this.applied && !this.options.keepHistory) {
        // `keepHistory` turned off during an Apply that failed, and the history ends with the edit it left open
        this.endHistory()
      }
      else {
        this.leaveEdit()
      }
      this.showStatus()
      this.refresh()
      this.restoreFocus(hadFocus)
      this.emitChange()
    }
  }

  /**
   * Applies the edits. The result becomes the image on display, and the `apply` event carries it. The history stays,
   * so the next `edit()` goes on with the same edits, unless `keepHistory` is `false`. With every edit undone, the
   * result is the source. If it fails, the `error` event reports it and the edit stays open. The promise resolves
   * either way.
   *
   * @example
   * pic.on('apply', ({ blob, type }) => upload(blob, type))
   * await pic.apply()
   */
  async apply(): Promise<void> {
    const image = this.image
    const steps = toPipelineSteps(this.history.done)
    const watermark = watermarkSetting(this.history.done)
    if (!this.canEdit() || !image || !this.hasChanges()) {
      return
    }

    const id = this.loadId
    const edit = this.editId
    const outdated = () => id !== this.loadId || edit !== this.editId
    this.busy = true
    this.failure = null
    this.showStatus()
    this.refresh()
    this.emitChange()

    try {
      const exported = await exportImage({
        image: image.element,
        width: image.width,
        height: image.height,
        steps,
        watermark,
        run: (source, pipelineSteps) => this.runner.run(source, pipelineSteps),
        source: this.source,
        output: this.options.output,
        maxOutputSize: this.options.maxOutputSize,
      })
      const loaded = await loadImage(exported.blob)
      if (outdated()) {
        loaded.release()
        return
      }
      const hadFocus = this.shell.hasFocus()
      this.busy = false
      this.mode = 'view'
      if (this.options.keepHistory) {
        this.applied?.result.release()
        this.applied = {
          history: this.history,
          result: loaded,
          edits: this.resultKey(),
        }
        this.showStatus()
        this.resetView()
      }
      else {
        this.applied?.result.release()
        this.applied = null
        this.history = createHistory()
        this.preview.clear()
        this.setImage(loaded, 'ready')
      }
      this.setSaved(exported.blob)
      this.restoreFocus(hadFocus)
      this.announce(this.labels.applied)
      this.emit('apply', exported)
      this.emitChange()
    }
    catch (cause) {
      if (outdated()) {
        return
      }
      this.busy = false
      this.failure = 'apply'
      this.showStatus()
      this.refresh()
      this.emit('error', {
        error: asError(cause),
        phase: 'apply',
      })
    }
  }

  /**
   * Saves the image on display as a file: the result of the last Apply, or else the source.
   * The `download` event comes first and can stop it. It does nothing while editing, because the edits are not applied yet.
   *
   * @example
   * // Save it through your server instead
   * pic.on('download', ({ preventDefault }) => {
   *   preventDefault()
   *   window.location.assign('/api/documents/42/file')
   * })
   */
  download(): void {
    const saved = this.saved
    if (this.mode !== 'view' || this.loadStatus !== 'ready' || !saved) {
      return
    }
    let prevented = false
    const filename = downloadName(saved.source, this.source, this.options.filename)
    this.emit('download', {
      source: saved.source,
      filename,
      preventDefault: () => {
        prevented = true
      },
    })
    if (!prevented) {
      saved.url ??= typeof saved.source === 'string'
        ? saved.source
        : URL.createObjectURL(saved.source)
      saveFile(saved.url, filename)
    }
  }

  /** Loads the current `src` again, which brings back the original after applying edits, and ends their history. */
  reload(): void {
    if (this.source !== undefined) {
      this.load(this.source)
    }
  }

  /**
   * Removes the viewer and releases everything it holds, such as its worker and the memory of its images. It is safe to
   * call twice. The Vue and React components call it on unmount.
   *
   * @example
   * pic.destroy()
   */
  destroy(): void {
    if (this.destroyed) {
      return
    }
    this.destroyed = true
    this.loadId++
    for (const cleanup of this.cleanups) {
      cleanup()
    }
    this.closeTool()
    this.renderer.destroy()
    this.runner.destroy()
    this.preview.destroy()
    this.applied?.result.release()
    this.applied = null
    this.image?.release()
    this.image = null
    this.setSaved(undefined)
    this.shell.root.remove()
    this.events.clear()
  }

  private scene(): Scene | null {
    const shown = this.shownImage()
    return shown && {
      image: shown.element,
      imageSize: shown,
      view: this.view.current,
      viewport: this.view.viewport,
      drawOverlay: this.session?.handle.drawOverlay,
      watermark: this.shownWatermark(),
    }
  }

  /**
   * The text of the watermark over the image on display, as the result will have it, or an empty string. The result of
   * an Apply has it in its pixels already. Crop and Straighten show the image without it, because it is laid out again
   * on the image that they leave.
   */
  private shownWatermark(): string {
    const tool = this.session?.tool.id
    if (this.mode !== 'edit' || tool === 'crop' || tool === 'perspective') {
      return ''
    }
    return this.setting('watermark').text
  }

  private toolHost(): ToolHost {
    return {
      layer: this.shell.handles,
      frameSize: () => this.view.frameSize(),
      frameToViewport: point => this.view.frameToViewport(point),
      viewportToFrame: point => this.view.viewportToFrame(point),
      reveal: point => this.view.reveal(point),
      requestPaint: () => this.renderer.requestPaint(),
      setHint: (text) => {
        const before = this.hint()
        this.hintOverride = text
        this.editBar.setHint(this.hint())
        this.refreshCursor()
        // A tool that closes lets go of its corner too, and the close reports the new state itself
        if (this.session && this.hint() !== before) {
          this.emitChange()
        }
      },
      announce: text => this.announce(text),
      labels: () => this.labels,
      photoFrame: () => photoFrame(this.image!, toPipelineSteps(this.history.done)),
      findDocument: wanted => findDocument(this.image!, toPipelineSteps(this.history.done).filter(isShapeStep), this.runner, wanted),
      aspectRatio: () => this.options.aspectRatio,
      paperSize: () => this.paperSize,
      redactColor: () => this.redactColor,
      selectionMoved: () => {
        this.refreshCursor()
        if (this.canConfirm() !== this.couldConfirm) {
          this.refresh()
          this.emitChange()
        }
      },
      paintMagnifier: (context, magnifier) => paintMagnifier(context, magnifier, {
        view: this.view.current,
        image: this.shownImage()!,
        viewport: this.view.viewport,
      }),
    }
  }

  /** What the open tool asks of the user: its hint, or what replaces it. Only a tool with a selection has one. */
  private hint(): string | null {
    const key = this.session?.handle.hint?.() ?? this.session?.tool.hint
    return this.session
      ? this.hintOverride ?? (key ? this.labels[key] : null)
      : null
  }

  /** The open tool, with a selection or a panel of settings of its own. */
  private openToolId(): ToolId | null {
    return this.session?.tool.id ?? this.draft?.tool ?? null
  }

  /** Whether a tool is open and Done can keep what it shows. */
  private canConfirm(): boolean {
    return this.session
      ? this.session.handle.canConfirm?.() ?? true
      : this.draft !== null
  }

  /** Whether the edits can change: while editing, with no work on its way and no tool open. */
  private canEdit(): boolean {
    return this.mode === 'edit' && !this.busy && !this.openToolId()
  }

  /** The setting of a tool with a panel, as the viewer shows it. */
  private setting<Id extends PanelId>(id: Id): PanelSettings[Id] {
    return shownSetting(id, this.draft, this.history.done)
  }

  /** Changes what an open tool shows, without any edit, or adds an edit if no tool is open. */
  private changeSetting<Id extends PanelId>(id: Id, change: Partial<PanelSettings[Id]>): void {
    const checked = checkSetting(id, change)
    const draft = changeDraft(id, checked, this.draft)
    if (!draft) {
      const edit = this.canEdit() && settingEdit(id, checked, this.history.done, this.options)
      if (edit) {
        this.addOperation(edit)
      }
    }
    else if (JSON.stringify(draft) !== JSON.stringify(this.draft)) {
      this.draft = draft
      this.updatePreview()
      this.refresh()
      this.emitChange()
    }
  }

  /**
   * Closes the open tool, and runs `settle` before the focus goes back to its button. A page that reacts to the focus,
   * such as by applying, then finds the edit already in place.
   */
  private closeTool(settle?: () => void): void {
    const id = this.openToolId()
    if (!id) {
      return
    }
    const hadFocus = this.shell.hasFocus()
    // Gone before it deactivates, so the hint it clears on the way out does not report a state half closed
    const session = this.session
    this.session = null
    session?.handle.deactivate()
    this.hintOverride = null
    this.draft = null
    this.paperSize = 'auto'
    this.editBar.setActiveTool(null)
    settle?.()
    if (hadFocus && this.options.toolbar) {
      this.editBar.focus(id)
    }
  }

  private emit<Name extends keyof PaperPicEvents>(name: Name, payload: PaperPicEvents[Name]): void {
    this.events.emit(name, payload)
  }

  /** Reports the state to the listeners of `change`. */
  private emitChange(): void {
    this.emit('change', this.getState())
  }

  /** Tells screen readers about a change that the focus alone does not show. The message on screen stays. */
  private announce(text: string): void {
    this.shell.announce(text)
  }

  /** Puts the keyboard focus back on the toolbar, because the button that had it may be gone. */
  private restoreFocus(hadFocus: boolean): void {
    if (hadFocus && this.options.toolbar) {
      this.toolbar.focus()
    }
  }

  private async load(source: PaperPicSource | undefined): Promise<void> {
    // A destroyed viewer has nowhere to show an image, and nothing would release it
    if (this.destroyed) {
      return
    }
    const id = ++this.loadId
    this.source = source
    this.setSaved(source)
    // The result of an Apply stays on display while the image loads
    this.endHistory()

    if (source === undefined) {
      this.setImage(null, 'empty')
      return
    }

    this.loadStatus = 'loading'
    this.showStatus()
    this.refresh()
    try {
      const loaded = await loadImage(source)
      if (id !== this.loadId) {
        loaded.release()
        return
      }
      this.setImage(loaded, 'ready')
      this.emit('load', { width: loaded.width, height: loaded.height })
    }
    catch (cause) {
      if (id !== this.loadId) {
        return
      }
      this.setImage(null, 'error')
      this.emit('error', {
        error: asError(cause),
        phase: 'load',
      })
    }
  }

  /** Changes what a download saves, and frees the address of the file it saved before. */
  private setSaved(source: PaperPicSource | undefined): void {
    if (this.saved?.url && this.saved.url !== this.saved.source) {
      URL.revokeObjectURL(this.saved.url)
    }
    this.saved = source === undefined
      ? null
      : { source, url: null }
  }

  private setImage(image: LoadedImage | null, status: PaperPicState['status']): void {
    this.image?.release()
    this.image = image
    this.loadStatus = status
    this.view.reset()
    this.showStatus()
    this.applyViewport()
  }

  /**
   * Ends the edit without a trace, back to the edits of the last Apply, or to none before the first one. An Apply in
   * progress is ignored when it finishes, because `editId` changes.
   */
  private leaveEdit(): void {
    this.editId++
    this.closeTool()
    this.mode = 'view'
    this.busy = false
    this.failure = null
    if (this.applied) {
      this.history = this.applied.history
      // The view shows the result, and the preview of those edits gets ready for the next Edit
      this.updatePreview()
      this.resetView()
      return
    }
    this.history = createHistory()
    this.preview.clear()
    this.syncRotation()
  }

  /**
   * Ends the edit and the history of `keepHistory`: the result of the last Apply becomes the image, and the source and
   * the edits go. A new `src`, `reload()`, a change of `editable` and turning `keepHistory` off end them.
   */
  private endHistory(): void {
    const applied = this.applied
    // First, so the edit ends with no edits at all
    this.applied = null
    this.leaveEdit()
    if (applied) {
      this.setImage(applied.result, 'ready')
    }
  }

  /** Whether the edits differ from those of the last Apply, or from none before the first one, so Apply has something to do. */
  private hasChanges(): boolean {
    return this.mode === 'edit' && this.resultKey() !== (this.applied?.edits ?? NO_RESULT)
  }

  /** What the edits make of the image, as a key: the steps of its pixels, and the text of the watermark over them. */
  private resultKey(): string {
    return JSON.stringify({
      steps: toPipelineSteps(this.history.done),
      watermark: watermarkSetting(this.history.done),
    })
  }

  /** The image on display: the result of the last Apply that kept its history while viewing, or else the preview of the edits, or the image. */
  private shownImage(): LoadedImage | null {
    return this.mode === 'view' && this.applied
      ? this.applied.result
      : this.preview.current ?? this.image
  }

  /** The turn of the image on display: the one that the edits leave for the view, or none for a result, which has it in its pixels. */
  private shownRotation(): Rotation {
    return this.mode === 'view' && this.applied
      ? 0
      : trailingRotation(this.history.done)
  }

  /** Shows the image on display fitted, as a new image shows, because it changed between a result and the edits. */
  private resetView(): void {
    this.view.reset(this.shownRotation())
    this.applyViewport()
  }

  private addOperation(operation: Operation): void {
    if (this.canEdit()) {
      this.setHistory(addToHistory(this.history, operation))
    }
  }

  private setHistory(history: History<Operation>): void {
    this.history = history
    this.failure = null
    this.updatePreview()
    this.showStatus()
    this.refresh()
    this.emitChange()
  }

  /** The edits decide the rotation on display, so Undo and Cancel restore it. */
  private syncRotation(): void {
    if (this.options.editable) {
      this.view.setRotation(this.shownRotation())
    }
  }

  /** What the preview shows. Straighten leaves out black and white, because the edges of the paper are hard to find on a cleaned image. */
  private previewEdits(): PreviewEdits {
    return {
      done: this.history.done,
      draft: this.draft && draftTones(this.draft, this.history.done, this.options),
      withoutThreshold: this.session?.tool.id === 'perspective',
    }
  }

  /** Makes the pixels on display match the edits. */
  private updatePreview(): void {
    if (this.preview.update()) {
      this.syncRotation()
    }
  }

  /**
   * Whether a tool that works on the frame on display can open: only once the pixels on display are those of the edits.
   * After a preview fails, or before the one of the edits restored by Cancel arrives, the frame can have another shape.
   */
  private canOpenFrameTool(): boolean {
    return this.preview.isCurrent()
  }

  /** Keeps the edit open, and reports that its pixels could not be shown. */
  private previewFailed(cause: unknown): void {
    if (this.mode === 'view') {
      // Nothing on display needed it. The next Edit asks for it again, and reports a failure then
      this.showStatus()
      return
    }
    this.failure = 'preview'
    this.showStatus()
    this.refresh()
    this.emit('error', {
      error: asError(cause),
      phase: 'preview',
    })
  }

  /** Shows other pixels. A new shape starts from a fitted view, and the same shape keeps the zoom, as when the threshold changes. */
  private previewChanged(sameSize: boolean): void {
    if (this.mode === 'view' && this.applied) {
      // The view shows the result of the last Apply, and stays as the user left it
      this.showStatus()
      return
    }
    if (sameSize) {
      this.syncRotation()
    }
    else {
      this.view.reset(this.shownRotation())
    }
    this.applyViewport()
    this.showStatus()
  }

  private showStatus(): void {
    const texts = {
      empty: '',
      ready: '',
      loading: this.labels.loading,
      error: this.labels.loadError,
    }
    const failures = {
      apply: this.labels.applyError,
      preview: this.labels.previewError,
    }
    const text = this.busy
      ? this.labels.processing
      : this.failure
        ? failures[this.failure]
        : texts[this.loadStatus]
    this.shell.showMessage(text)
    // A preview that gets ready while viewing changes nothing on display
    const previewing = this.preview.pending && this.mode === 'edit'
    this.shell.setBusy(this.busy || previewing || this.loadStatus === 'loading')
  }

  /** How far past its sides the image can go, so the part under the toolbar can come out from behind it. Editing hides the toolbar. */
  private toolbarClearance(): number {
    if (this.toolbar.element.hidden) {
      return 0
    }
    this.toolbarWidth ??= this.toolbar.element.offsetWidth
    return this.toolbarWidth + TOOLBAR_GAP
  }

  private measure(): void {
    if (this.destroyed) {
      return
    }
    this.view.viewport = this.shell.viewportSize()
    this.renderer.resize(this.view.viewport, globalThis.devicePixelRatio || 1)
    this.applyViewport()
    this.renderer.paintNow()
  }

  /** Adapts the view to the image on display and to the size of the viewer, and the interface to the view. */
  private applyViewport(): void {
    this.view.adapt()
    this.refresh()
  }

  /** Makes the whole interface match the state: the bars, the mode and the view. */
  private refresh(): void {
    const state = this.getState()
    const zoom = this.view.canZoom()
    this.couldConfirm = state.canConfirm
    // The toolbar may change size with the interface, such as when it shows again after editing. Watching it with the
    // observer of the viewer made the browser report a loop, because measuring the viewer changes the toolbar
    this.toolbarWidth = null

    this.toolbar.update({
      fit: this.view.current.fit,
      canEdit: this.options.editable && this.mode === 'view' && this.loadStatus === 'ready',
      ...zoom,
      canRotate: !this.options.editable,
      canDownload: this.options.download && this.mode === 'view' && this.loadStatus === 'ready',
    })
    this.toolbar.setVisible(this.options.toolbar && this.mode === 'view')
    this.editBar.setVisible(this.mode === 'edit' && this.options.toolbar)
    this.editBar.update({
      ...state,
      canOpenTool: this.canOpenFrameTool(),
      ...zoom,
    })
    this.shell.showState(state)
    this.refreshView(zoom)
  }

  /**
   * Makes what follows the view match it: the zoom and fit buttons, the handles of an open tool, the cursor and the
   * image. A pan or a zoom needs nothing else, and it can come on every move of the pointer.
   */
  private refreshView(zoom = this.view.canZoom()): void {
    this.toolbar.updateView({ fit: this.view.current.fit, ...zoom })
    this.editBar.updateView(zoom)
    this.session?.handle.update()
    this.shell.setPannable(this.view.canPan())
    this.refreshCursor()
    this.renderer.requestPaint()
  }

  /** Shows whether a drag on the image draws the selection of the open tool instead of panning. */
  private refreshCursor(): void {
    this.shell.setDrawable(this.session?.handle.canDrag?.() ?? false)
  }

  /**
   * Zooms one step around the center. With `anchored`, an open tool can keep a point in place instead, such as the corner
   * the user is placing, so the zoom of its panel and the keys never push that corner off screen.
   */
  private stepZoom(factor: number, anchored = false): void {
    const anchor = anchored
      ? this.session?.handle.anchor?.() ?? undefined
      : undefined
    this.view.zoomTo(this.view.current.zoom * factor, anchor)
    if (this.view.ready) {
      this.announce(this.labels.zoomLevel(Math.round(this.view.current.zoom * 100)))
    }
  }

  /** Runs a key's command. Returns whether it did something, so other keys keep their usual effect. */
  private runKey(command: KeyCommand, target: EventTarget | null): boolean {
    const editing = this.mode === 'edit'
    switch (command.type) {
      case 'zoomIn':
        this.stepZoom(ZOOM_STEP, true)
        return true
      case 'zoomOut':
        this.stepZoom(1 / ZOOM_STEP, true)
        return true
      case 'fit':
        this.fit('image')
        return true
      case 'pan':
        // An arrow that moves nothing keeps its usual effect, so the page scrolls, as it does under one finger
        return this.view.pan(command.deltaX, command.deltaY)
      case 'undo':
        this.undo()
        return editing
      case 'redo':
        this.redo()
        return editing
      case 'cancel':
        if (this.openToolId()) {
          // A selected corner lets go first, and the next Esc closes the tool
          if (!this.session?.handle.escape?.()) {
            this.cancelTool()
          }
          return true
        }
        // Without the built-in bar there is nowhere to ask, and a custom interface decides what Esc does
        if (editing && this.options.toolbar) {
          this.editBar.requestCancel({
            cancel: () => this.cancel(),
          })
          return true
        }
        return false
      case 'apply':
        // Enter on a button must press that button, but a corner handle and a ruler confirm the tool
        if (this.openToolId() && (this.shell.viewport.contains(target as Node) || target instanceof HTMLInputElement)) {
          this.confirmTool()
          return true
        }
        if (editing && target === this.shell.viewport) {
          this.apply()
          return true
        }
        return false
    }
  }
}
