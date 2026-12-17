import type { Drag } from '../input/gestures'
import type { AdjustSetting, FinishSetting, Operation } from '../pipeline/operations'
import type { PhotoFrame } from '../pipeline/photo-frame'
import type { PaperSize } from '../processing/paper'
import type { RedactColor } from '../processing/redact'
import type { Point, Quad, Size } from '../processing/types'
import type { Magnifier } from '../render/magnifier'
import type { ViewPoint } from '../state/view'
import type { PaperPicLabels } from '../ui/labels'

/**
 * The tools the edit bar can offer. `perspective` is Straighten, and `finish` is Clean up.
 *
 * @see https://paperpic.dev/reference/options#tools
 */
export type ToolId = 'adjust' | 'crop' | 'finish' | 'flip' | 'perspective' | 'redact' | 'rotate' | 'watermark'

/** What a button of a tool can do to the edit in progress. */
export interface ToolContext {
  addOperation: (operation: Operation) => void
  /** Opens a tool with a selection or a panel of its own, which closes with Done or Cancel. */
  openTool: (id: ToolId) => void
}

/** A button in the edit bar. */
export interface ToolAction {
  /** Its icon, when it is not the one named by `id`. */
  icon?: 'rotateDocument'
  /** Its key in `PaperPicLabels`, which its `data-paperpic-control` also holds, and in `PaperPicIcons`. */
  id: 'adjust' | 'crop' | 'finish' | 'flip' | 'perspective' | 'redact' | 'rotateLeft' | 'watermark'
  run: (context: ToolContext) => void
}

/**
 * What an open tool can use. It works in the frame: the image as the user sees it, turned and at full resolution.
 */
export interface ToolHost {
  announce: (text: string) => void
  /** The proportions the consumer knows for the document, as width divided by height. */
  aspectRatio: () => number | undefined
  /**
   * Looks for the document in the image. Its corners are fractions of the frame, or `null` if none is likely enough.
   * The search stops before its next heavy part once `wanted` says that nobody can use its result.
   */
  findDocument: (wanted: () => boolean) => Promise<Quad | null>
  frameSize: () => Size
  frameToViewport: (point: Point) => ViewPoint
  labels: () => PaperPicLabels
  /** The layer for the elements of the tool, on top of the image. */
  layer: HTMLElement
  /** Paints a magnified part of the image. */
  paintMagnifier: (context: CanvasRenderingContext2D, magnifier: Magnifier) => void
  /** The paper that Straighten gives its result the proportions of. */
  paperSize: () => PaperSize
  /** Where the image on display sits in the photo it comes from. */
  photoFrame: () => PhotoFrame
  /** The color that Redact covers with. */
  redactColor: () => RedactColor
  requestPaint: () => void
  /** Moves the image, if it can, until a point of the frame is on screen. */
  reveal: (point: Point) => void
  /** The selection has moved and stays there, so Done may have become available or not. */
  selectionMoved: () => void
  /** Replaces the hint of the tool in the edit bar, or brings it back with `null`. */
  setHint: (text: string | null) => void
  viewportToFrame: (point: ViewPoint) => Point
}

/** The key of a hint in `PaperPicLabels`. */
export type HintLabel = 'cropHint' | 'perspectiveFound' | 'perspectiveHint' | 'redactHint'

/** A tool while it is open. */
export interface ToolSession {
  /** The point of the viewport that the zoom buttons keep in place, such as the corner the user is placing, or `null` for the center. */
  anchor?: () => ViewPoint | null
  /** Whether Done can keep the selection. Without it, Done always can. */
  canConfirm?: () => boolean
  /** Whether a drag on the image does something else than pan, which the pointer then shows. */
  canDrag?: () => boolean
  /** The edit the user chose, or `null` if it changes nothing. */
  confirm: () => Operation | null
  deactivate: () => void
  /** What a drag from a point of the viewport does, or `null` to pan. */
  drag?: (point: ViewPoint) => Drag | null
  /** Paints over the image, in CSS pixels of the viewport. */
  drawOverlay: (context: CanvasRenderingContext2D) => void
  /** Runs on `Esc` before the tool closes. Returns whether it used the key, which then leaves the tool open. */
  escape?: () => boolean
  /** Takes the keyboard focus. */
  focus: () => void
  /** What the tool asks of the user now. Without it, the hint of the tool stays. */
  hint?: () => HintLabel
  /** Runs on a tap on the image, at a point of the viewport. Returns whether it used the tap. */
  tap?: (point: ViewPoint) => boolean
  /** Adapts to a new zoom or position of the image. */
  update: () => void
}

/** A tool. Adding one means creating its file in `tools/` and registering it in `tools/index.ts`. */
export interface Tool {
  actions: readonly ToolAction[]
  /** Only for a tool with a selection of its own, such as corners. */
  activate?: (host: ToolHost) => ToolSession
  /** Tells the user what to do in the tool. */
  hint?: HintLabel
  id: ToolId
}

/** What Clean up shows: the finish, and the sensitivity of black and white. */
export type FinishPanelSetting = Pick<FinishSetting, 'mode' | 'sensitivity'>

/**
 * What an open Adjust, Clean up or Watermark shows, before Done turns it into one edit. These tools have a panel of
 * settings instead of a selection, so the viewer keeps their draft apart from the edits.
 */
export type PanelDraft
  = | { setting: AdjustSetting, tool: 'adjust' }
    | { setting: FinishPanelSetting, tool: 'finish' }
    /** The text of the field, as the user types it, with any spaces at its ends. */
    | { setting: { text: string }, tool: 'watermark' }
