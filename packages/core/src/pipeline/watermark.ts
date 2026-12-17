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

/**
 * The characters that set the direction of a text, as `dir="auto"` takes them: letters, and the marks left to right,
 * right to left and of Arabic letters, which do not show.
 */
const STRONG = /[\p{L}\u061C\u200E\u200F]/u
/** The strong characters that make a text run right to left: the letters of those scripts, and their marks. */
const RIGHT_TO_LEFT = /[\u200F\p{Script=Adlam}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Mandaic}\p{Script=Nko}\p{Script=Samaritan}\p{Script=Syriac}\p{Script=Thaana}]/u
/**
 * Anything that takes room when it shows, unlike spaces, control characters, invisible ones such as a zero-width space,
 * and accents, which sit on another letter and alone measure no width.
 */
const VISIBLE = /[^\p{Cc}\p{Default_Ignorable_Code_Point}\p{M}\p{White_Space}]/u

/** The 2D context of a canvas on the page, or of one that the main thread created off screen. */
type Context = Pick<CanvasRenderingContext2D, 'direction' | 'fillStyle' | 'fillText' | 'font' | 'measureText' | 'restore' | 'rotate' | 'save' | 'textAlign' | 'textBaseline' | 'translate'>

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
 * The text on one line, as the option and the method take it. A canvas draws a line break as a space, and a text field
 * cannot hold one, so it becomes a space.
 */
export function singleLine(text: string): string {
  return text.replace(/\r\n|[\r\n]/g, ' ')
}

/**
 * The text that a watermark shows, without the spaces at its ends. A text where nothing shows, such as one of spaces
 * or of zero-width spaces, shows nothing, so it means no watermark.
 */
export function visibleWatermark(text: string): string {
  const trimmed = text.trim()
  return VISIBLE.test(trimmed)
    ? trimmed
    : ''
}

/**
 * Repeats a text over an image of the given size, which the context paints at the origin. Spaces at its ends do not
 * count, so a text of spaces draws nothing.
 */
export function drawWatermark(context: Context, size: Size, text: string): void {
  const shown = visibleWatermark(text)
  if (!shown) {
    return
  }
  context.save()
  // A canvas on the page takes the direction of the page, and the one that encodes the result does not. Both take it
  // from the text instead, as its field does, so a text such as "Hi!" reads the same in both
  context.direction = textDirection(shown)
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

/** The direction of a text, from its first strong character, as `dir="auto"` gives it. */
function textDirection(text: string): CanvasDirection {
  const strong = STRONG.exec(text)?.[0]
  return strong !== undefined && RIGHT_TO_LEFT.test(strong)
    ? 'rtl'
    : 'ltr'
}
