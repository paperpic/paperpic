import type { NormalizedRect, PixelBuffer } from './types'
import { clamp } from './geometry'

/** A rectangle in whole pixels. */
export interface PixelRect {
  height: number
  width: number
  x: number
  y: number
}

/** Turns a normalized rectangle into whole pixels of an image, always inside it and at least 1 pixel wide and high. */
export function cropBox(rect: NormalizedRect, width: number, height: number): PixelRect {
  const x = clamp(Math.round(rect.x * width), 0, width - 1)
  const y = clamp(Math.round(rect.y * height), 0, height - 1)
  return {
    x,
    y,
    width: clamp(Math.round(rect.width * width), 1, width - x),
    height: clamp(Math.round(rect.height * height), 1, height - y),
  }
}

/** Copies a rectangle out of an image. */
export function cropPixels(source: PixelBuffer, rect: NormalizedRect): PixelBuffer {
  const { x, y, width, height } = cropBox(rect, source.width, source.height)
  const data = new Uint8ClampedArray(width * height * 4)
  const rowLength = width * 4
  for (let row = 0; row < height; row++) {
    const start = ((y + row) * source.width + x) * 4
    data.set(source.data.subarray(start, start + rowLength), row * rowLength)
  }
  return { data, width, height }
}
