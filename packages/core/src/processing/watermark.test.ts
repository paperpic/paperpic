import type { Point, Size } from './types'
import type { WatermarkLayout } from './watermark'
import { describe, expect, it } from 'vitest'
import { layoutWatermark } from './watermark'

/** A text about as wide as 20 letters of a usual sans-serif font. */
const TEXT_WIDTH = 11

/** Where a point of the rows falls on the image, in pixels from its top left corner. */
function onImage({ angle, center }: WatermarkLayout, { x, y }: Point): Point {
  return {
    x: center.x + x * Math.cos(angle) - y * Math.sin(angle),
    y: center.y + x * Math.sin(angle) + y * Math.cos(angle),
  }
}

/** Where a point of the image falls on the rows, from the center of the image. */
function onRows({ angle, center }: WatermarkLayout, { x, y }: Point): Point {
  const dx = x - center.x
  const dy = y - center.y
  return {
    x: dx * Math.cos(angle) + dy * Math.sin(angle),
    y: -dx * Math.sin(angle) + dy * Math.cos(angle),
  }
}

/** The distance from a point of the image to the nearest letter of any repeat, along the rows and across them. */
function distanceToText(layout: WatermarkLayout, textWidth: number, point: Point): number {
  const { x, y } = onRows(layout, point)
  const half = textWidth * layout.fontSize / 2
  return Math.min(...layout.positions.map((position) => {
    const along = Math.max(0, Math.abs(x - position.x) - half)
    const across = Math.max(0, Math.abs(y - position.y) - layout.fontSize / 2)
    return Math.hypot(along, across)
  }))
}

function grid({ width, height }: Size, steps: number): Point[] {
  return Array.from({ length: (steps + 1) ** 2 }, (_, index) => ({
    x: (index % (steps + 1)) / steps * width,
    y: Math.floor(index / (steps + 1)) / steps * height,
  }))
}

describe('layoutWatermark', () => {
  it('turns the rows 30 degrees, rising to the right', () => {
    const layout = layoutWatermark({ width: 1000, height: 800 }, TEXT_WIDTH)
    expect(layout.angle).toBeCloseTo(-Math.PI / 6)
    const start = onImage(layout, { x: 0, y: 0 })
    const along = onImage(layout, { x: 100, y: 0 })
    expect(along.x).toBeGreaterThan(start.x)
    expect(along.y).toBeLessThan(start.y)
    expect(layout.center).toEqual({ x: 500, y: 400 })
  })

  it('sizes the text by the shorter side of the image', () => {
    expect(layoutWatermark({ width: 4000, height: 2400 }, TEXT_WIDTH).fontSize).toBeCloseTo(100)
    expect(layoutWatermark({ width: 2400, height: 4000 }, TEXT_WIDTH).fontSize).toBeCloseTo(100)
  })

  it('shrinks a long text until the row through the center holds it', () => {
    // At 30 degrees, that row leaves a square image of 1200 at its sides, after 1200 / cos(30°)
    const { fontSize } = layoutWatermark({ width: 1200, height: 1200 }, 60)
    expect(fontSize).toBeLessThan(1200 / 24)
    expect(60 * fontSize).toBeCloseTo(0.9 * 1200 / Math.cos(Math.PI / 6))
  })

  it('covers the whole image, with every point near some text', () => {
    for (const size of [
      { width: 1600, height: 1000 },
      { width: 600, height: 1800 },
      { width: 900, height: 900 },
      { width: 3000, height: 40 },
      { width: 40, height: 3000 },
    ]) {
      const layout = layoutWatermark(size, TEXT_WIDTH)
      // Half the space between two rows, and half the gap between two repeats along the nearest one. At an edge the
      // nearest repeat can be one left out, which only reaches past the image
      const reach = 1.5 * layout.fontSize
      for (const point of grid(size, 20)) {
        expect(distanceToText(layout, TEXT_WIDTH, point)).toBeLessThanOrEqual(reach)
      }
    }
  })

  it('shifts every other row by half a repeat, so the gaps do not line up', () => {
    const layout = layoutWatermark({ width: 1000, height: 1000 }, TEXT_WIDTH)
    const repeat = (TEXT_WIDTH + 2) * layout.fontSize
    const starts = (y: number) => layout.positions
      .filter(position => Math.abs(position.y - y) < 1e-6)
      .map(position => ((position.x % repeat) + repeat) % repeat)
    const rowStep = 3 * layout.fontSize
    expect(starts(0).every(start => start < 1e-6 || repeat - start < 1e-6)).toBe(true)
    expect(starts(rowStep).every(start => Math.abs(start - repeat / 2) < 1e-6)).toBe(true)
  })

  it('leaves out the repeats that cannot reach the image', () => {
    const size = { width: 2000, height: 500 }
    const layout = layoutWatermark(size, TEXT_WIDTH)
    const half = TEXT_WIDTH * layout.fontSize / 2
    for (const position of layout.positions) {
      const { x, y } = onImage(layout, position)
      expect(x).toBeGreaterThanOrEqual(-half)
      expect(x).toBeLessThanOrEqual(size.width + half)
      expect(y).toBeGreaterThanOrEqual(-half)
      expect(y).toBeLessThanOrEqual(size.height + half)
    }
  })

  it('has the same layout at any scale, so a preview matches the result', () => {
    const preview = layoutWatermark({ width: 1500, height: 1000 }, TEXT_WIDTH)
    const result = layoutWatermark({ width: 4500, height: 3000 }, TEXT_WIDTH)
    expect(result.fontSize).toBeCloseTo(preview.fontSize * 3)
    expect(result.positions).toHaveLength(preview.positions.length)
    result.positions.forEach((position, index) => {
      expect(position.x).toBeCloseTo(preview.positions[index]!.x * 3)
      expect(position.y).toBeCloseTo(preview.positions[index]!.y * 3)
    })
  })

  it('tries only the repeats near a long and thin image, so its layout stays quick', () => {
    // Trying every repeat of every row would take billions of tries here, and time out
    const layout = layoutWatermark({ width: 20000, height: 1 }, TEXT_WIDTH)
    expect(layout.positions.length).toBeGreaterThan(0)
  })

  it('places nothing for a text with no width', () => {
    expect(layoutWatermark({ width: 100, height: 100 }, 0)).toMatchObject({ fontSize: 0, positions: [] })
  })
})
