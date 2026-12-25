import type { Point, Quad } from './types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function distance(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y)
}

export function midpoint(from: Point, to: Point): Point {
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
}

/** The corners of a rectangle, from its top left one, clockwise. */
export function rectangleCorners(left: number, top: number, right: number, bottom: number): Quad {
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ]
}

/** Changes each corner, and keeps their order. */
export function mapQuad([first, second, third, fourth]: Quad, change: (corner: Point, index: number) => Point): Quad {
  return [
    change(first, 0),
    change(second, 1),
    change(third, 2),
    change(fourth, 3),
  ]
}

/** Turns corners given as fractions of an image into its pixels. */
export function scaleQuad(quad: Quad, width: number, height: number): Quad {
  return mapQuad(quad, ({ x, y }) => ({ x: x * width, y: y * height }))
}

/** The area of a shape, positive if its corners go clockwise on screen, where y grows downwards. */
export function signedArea(points: readonly Point[]): number {
  let doubled = 0
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length]!
    doubled += point.x * next.y - next.x * point.y
  })
  return doubled / 2
}

/**
 * How the outline turns from the side that starts at a corner to the side after it, as their cross product: positive
 * if it turns clockwise on screen. Divided by the lengths of both sides, it is the sine of the turn.
 */
export function turnAfter(quad: Quad, index: number): number {
  const corner = quad[index]!
  const next = quad[(index + 1) % 4]!
  const last = quad[(index + 2) % 4]!
  return (next.x - corner.x) * (last.y - next.y) - (next.y - corner.y) * (last.x - next.x)
}
