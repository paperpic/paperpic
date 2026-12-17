import type { Size } from '../processing/types'
import { layoutWatermark } from '../processing/watermark'

/** The longest text of a watermark, in characters, so it stays readable when it shrinks to fit a row. */
export const WATERMARK_MAX_LENGTH = 100

/** The sans-serif font of the system, which every device has. */
const FONT_FAMILY = 'sans-serif'
/** A mid gray at half opacity, which reads on white paper and on dark areas, and leaves what is under it legible. */
const COLOR = 'rgb(128 128 128 / 50%)'
/** The height of the text that measures its width. Any size works, since the width grows with it. */
const MEASURE_SIZE = 100

/** The 2D context of a canvas on the page, or of one that the main thread created off screen. */
type Context = Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillText' | 'font' | 'measureText' | 'restore' | 'rotate' | 'save' | 'textAlign' | 'textBaseline' | 'translate'>

/**
 * Checks the text of a watermark, which the option and the method take.
 *
 * @throws {RangeError} If it is not a text, or it is longer than `WATERMARK_MAX_LENGTH`.
 */
export function assertWatermarkText(name: string, text: unknown): asserts text is string {
  if (typeof text !== 'string' || text.length > WATERMARK_MAX_LENGTH) {
    const got = typeof text === 'string'
      ? `${text.length} characters`
      : String(text)
    throw new RangeError(`${name} must be a text of up to ${WATERMARK_MAX_LENGTH} characters, got ${got}`)
  }
}

/**
 * Repeats a text over an image of the given size, which the context paints at the origin. Spaces at its ends do not
 * count, so a text of spaces draws nothing.
 */
export function drawWatermark(context: Context, size: Size, text: string): void {
  const shown = text.trim()
  if (!shown) {
    return
  }
  context.save()
  context.font = `bold ${MEASURE_SIZE}px ${FONT_FAMILY}`
  const { angle, center, fontSize, positions } = layoutWatermark(size, context.measureText(shown).width / MEASURE_SIZE)
  context.font = `bold ${fontSize}px ${FONT_FAMILY}`
  context.fillStyle = COLOR
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.translate(center.x, center.y)
  context.rotate(angle)
  for (const { x, y } of positions) {
    context.fillText(shown, x, y)
  }
  context.restore()
}
