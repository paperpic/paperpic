import type { Point, Quad, Size } from '../processing/types'
import { boxAxes, boxCorners, boxOf } from '../processing/box'
import { clamp, mapQuad, rectangleCorners, turnAfter } from '../processing/geometry'

/** Decides where the corners end up when the user moves one of them towards a point. */
export type ConstrainCorner = (corners: Quad, index: number, point: Point, frame: Size) => Quad

/** The smallest selection, in image pixels. */
const MIN_SIDE = 16

/** The smallest side of a selection that may be turned, which fits both the width and the height of a very small image. */
function minSideIn({ width, height }: Size): number {
  return Math.min(MIN_SIDE, width, height)
}

/** Keeps the corners a rectangle inside the frame, which never turns inside out. */
export const constrainToRectangle: ConstrainCorner = (corners, index, point, frame) => {
  const opposite = corners[(index + 2) % 4]!
  const isLeft = index === 0 || index === 3
  const isTop = index === 0 || index === 1
  const minWidth = Math.min(MIN_SIDE, frame.width)
  const minHeight = Math.min(MIN_SIDE, frame.height)
  // On a very small image, the selection starts smaller than the minimum, and the corner must still stay in the frame
  const x = isLeft
    ? clamp(point.x, 0, Math.max(0, opposite.x - minWidth))
    : clamp(point.x, opposite.x + minWidth, frame.width)
  const y = isTop
    ? clamp(point.y, 0, Math.max(0, opposite.y - minHeight))
    : clamp(point.y, opposite.y + minHeight, frame.height)
  return rectangleCorners(
    isLeft ? x : opposite.x,
    isTop ? y : opposite.y,
    isLeft ? opposite.x : x,
    isTop ? opposite.y : y,
  )
}

/** The part of a side between two points of it: at least `min` long, and inside the side. */
function span(from: number, to: number, min: number, side: number): [start: number, end: number] {
  const a = clamp(from, 0, side)
  const b = clamp(to, 0, side)
  const start = b < a
    ? Math.min(b, a - min)
    : a
  const inside = clamp(start, 0, side - min)
  return [
    inside,
    Math.max(inside + min, a, b),
  ]
}

/** The level rectangle between two points, inside the frame and never smaller than a selection can be. */
export function rectangleBetween(from: Point, to: Point, frame: Size): Quad {
  const minSide = minSideIn(frame)
  const [left, right] = span(from.x, to.x, minSide, frame.width)
  const [top, bottom] = span(from.y, to.y, minSide, frame.height)
  return rectangleCorners(left, top, right, bottom)
}

function isConvex(corners: Quad, minTurn: number): boolean {
  return corners.every((_, index) => turnAfter(corners, index) >= minTurn)
}

/**
 * Keeps the corners a convex shape inside the frame, so they can always be straightened.
 * A move that would break it slides along the side that still allows it, or stays where it was.
 */
export const constrainToConvex: ConstrainCorner = (corners, index, point, frame) => {
  const previous = corners[index]!
  const x = clamp(point.x, 0, frame.width)
  const y = clamp(point.y, 0, frame.height)
  const minSide = minSideIn(frame)
  const candidates = [
    { x, y },
    { x, y: previous.y },
    { x: previous.x, y },
  ]
  for (const candidate of candidates) {
    const moved = mapQuad(corners, (corner, position) => position === index
      ? candidate
      : corner)
    if (isConvex(moved, minSide * minSide)) {
      return moved
    }
  }
  return corners
}

/**
 * Keeps the corners a rectangle that may be turned. A corner resizes it along its own sides, while the opposite
 * corner stays, and the corner itself stays inside the frame.
 */
export const constrainToTurnedRectangle: ConstrainCorner = (corners, index, point, frame) => {
  const { angle } = boxOf(corners)
  const { across, down } = boxAxes(angle)
  const opposite = corners[(index + 2) % 4]!
  const target = {
    x: clamp(point.x, 0, frame.width),
    y: clamp(point.y, 0, frame.height),
  }
  const offset = { x: target.x - opposite.x, y: target.y - opposite.y }
  // Which way this corner lies from the opposite one, along each side
  const sideX = index === 1 || index === 2
    ? 1
    : -1
  const sideY = index >= 2
    ? 1
    : -1
  const minSide = minSideIn(frame)
  const width = Math.max(minSide, sideX * (offset.x * across.x + offset.y * across.y))
  const height = Math.max(minSide, sideY * (offset.x * down.x + offset.y * down.y))
  return boxCorners({
    angle,
    width,
    height,
    center: {
      x: opposite.x + (across.x * sideX * width + down.x * sideY * height) / 2,
      y: opposite.y + (across.y * sideX * width + down.y * sideY * height) / 2,
    },
  })
}
