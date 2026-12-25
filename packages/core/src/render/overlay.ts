import type { ViewPoint, ViewQuad } from '../state/view'
import { overlayColors } from './colors'

/** Paints a selection over the image, given the corners of the frame and of the selection in the viewport. */
export type PaintSelection = (context: CanvasRenderingContext2D, frame: ViewQuad, selection: ViewQuad) => void

/** Adds a closed shape to the path of a context. */
export function tracePath(context: CanvasRenderingContext2D, points: readonly ViewPoint[]): void {
  points.forEach(({ x, y }, index) => {
    if (index === 0) {
      context.moveTo(x, y)
    }
    else {
      context.lineTo(x, y)
    }
  })
  context.closePath()
}

/** Strokes the path of a context over a shadow twice as wide, so the line shows on white paper and on a dark table. */
export function strokeOverlay(context: CanvasRenderingContext2D, width: number): void {
  const { line, lineShadow } = overlayColors(context)
  context.lineWidth = width * 2
  context.strokeStyle = lineShadow
  context.stroke()
  context.lineWidth = width
  context.strokeStyle = line
  context.stroke()
}

/** Outlines a selection, or joins two points of it with a line. */
export function outlineSelection(context: CanvasRenderingContext2D, selection: readonly ViewPoint[]): void {
  context.beginPath()
  tracePath(context, selection)
  strokeOverlay(context, 1.5)
}

/** Dims what stays out of a selection, and outlines it. */
export const dimOutside: PaintSelection = (context, frame, selection) => {
  context.beginPath()
  tracePath(context, frame)
  tracePath(context, selection)
  context.fillStyle = overlayColors(context).dim
  context.fill('evenodd')
  outlineSelection(context, selection)
}
