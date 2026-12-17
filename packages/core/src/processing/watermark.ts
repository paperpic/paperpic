import type { Point, Size } from './types'

/** How steeply the rows of a watermark rise to the right, in degrees. */
const ROW_ANGLE = 30
/** The height of the text, as a fraction of the shorter side of the image. */
const TEXT_SIZE = 1 / 24
/** The distance from one row to the next, in heights of the text. */
const ROW_SPACING = 3
/** The space between two repeats of the text along a row, in heights of the text. */
const REPEAT_GAP = 2
/** How much of the row through the center a text that shrinks to fit may take. */
const ROW_FILL = 0.9

/** Where a watermark repeats its text over an image. */
export interface WatermarkLayout {
  /** The turn of the rows, in radians clockwise, as a canvas turns. It is negative, so the rows rise to the right. */
  angle: number
  /** The center of the image, which the rows turn around. */
  center: Point
  /** The height of the text, in pixels of the image. */
  fontSize: number
  /**
   * The middle of each repeat of the text, from the center of the image along the rows (`x`) and across them (`y`).
   * Only the repeats that can reach the image are there.
   */
  positions: Point[]
}

/**
 * Lays out the repeats of a text over an image of the given size. `textWidth` is the width of the text at a height of
 * 1, so the layout does not depend on how it is measured. Everything follows the size of the image, so a preview and
 * the result at full resolution have the same layout at their own scale.
 */
export function layoutWatermark({ width, height }: Size, textWidth: number): WatermarkLayout {
  const angle = -ROW_ANGLE * Math.PI / 180
  const center = { x: width / 2, y: height / 2 }
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  // The row through the center ends where it leaves the image, at a side or at the top and bottom
  const centerRow = Math.min(width / Math.abs(cosine), height / Math.abs(sine))
  const fontSize = textWidth > 0
    ? Math.min(Math.min(width, height) * TEXT_SIZE, ROW_FILL * centerRow / textWidth)
    : 0
  if (!(fontSize > 0)) {
    return {
      angle,
      center,
      fontSize: 0,
      positions: [],
    }
  }

  const textLength = textWidth * fontSize
  const repeat = textLength + REPEAT_GAP * fontSize
  const rowStep = ROW_SPACING * fontSize
  // Any point of the image is this close to its center, whatever the angle
  const reach = Math.hypot(width, height) / 2
  const rows = Math.ceil(reach / rowStep)
  const repeats = Math.ceil((reach + repeat) / repeat)
  const marginX = width / 2 + textLength / 2
  const marginY = height / 2 + textLength / 2

  const positions: Point[] = []
  for (let row = -rows; row <= rows; row++) {
    const y = row * rowStep
    // Each row starts half a repeat after the one above, so the gaps do not line up into a clear band
    const shift = Math.abs(row) % 2 === 1
      ? repeat / 2
      : 0
    // Only the stretch of the row near the image can reach it, so a long and thin image does not try every repeat of
    // its long rows. One more repeat at each end keeps rounding from dropping one that the test below keeps
    const [startX, endX] = stretch(cosine, -y * sine, marginX)
    const [startY, endY] = stretch(sine, y * cosine, marginY)
    const first = Math.max(-repeats, Math.ceil((Math.max(startX, startY) - shift) / repeat) - 1)
    const last = Math.min(repeats, Math.floor((Math.min(endX, endY) - shift) / repeat) + 1)
    for (let index = first; index <= last; index++) {
      const x = index * repeat + shift
      // The same point on the image, from its center
      const imageX = x * cosine - y * sine
      const imageY = x * sine + y * cosine
      if (Math.abs(imageX) <= marginX && Math.abs(imageY) <= marginY) {
        positions.push({ x, y })
      }
    }
  }
  return { angle, center, fontSize, positions }
}

/** Where `x` keeps `factor * x + offset` within `margin` of 0, as the first and last `x`. */
function stretch(factor: number, offset: number, margin: number): [number, number] {
  if (factor === 0) {
    return Math.abs(offset) <= margin
      ? [-Infinity, Infinity]
      : [Infinity, -Infinity]
  }
  const ends = [(-margin - offset) / factor, (margin - offset) / factor]
  return [
    Math.min(...ends),
    Math.max(...ends),
  ]
}
