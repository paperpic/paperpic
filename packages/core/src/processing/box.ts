import type { Point, Quad } from './types'
import { distance, midpoint } from './geometry'

/** A rectangle that may be turned: its center, its sides and the angle of its top side, in radians clockwise. */
export interface Box {
  angle: number
  center: Point
  height: number
  width: number
}

/** The box whose corners these are, in order from the top left one, as the turned rectangle sees them. */
export function boxOf(corners: Quad): Box {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners
  return {
    center: midpoint(topLeft, bottomRight),
    width: distance(topLeft, topRight),
    height: distance(topLeft, bottomLeft),
    angle: Math.atan2(topRight.y - topLeft.y, topRight.x - topLeft.x),
  }
}

/** The directions of the sides of a box turned by an angle: along its top side, and down its left side. */
export function boxAxes(angle: number): { across: Point, down: Point } {
  return {
    across: {
      x: Math.cos(angle),
      y: Math.sin(angle),
    },
    down: {
      x: -Math.sin(angle),
      y: Math.cos(angle),
    },
  }
}

/** The corners of a box, from its top left one, clockwise. */
export function boxCorners({ center, width, height, angle }: Box): Quad {
  const { across, down } = boxAxes(angle)
  const corner = (alongWidth: number, alongHeight: number): Point => ({
    x: center.x + across.x * alongWidth * width / 2 + down.x * alongHeight * height / 2,
    y: center.y + across.y * alongWidth * width / 2 + down.y * alongHeight * height / 2,
  })
  return [
    corner(-1, -1),
    corner(1, -1),
    corner(1, 1),
    corner(-1, 1),
  ]
}
