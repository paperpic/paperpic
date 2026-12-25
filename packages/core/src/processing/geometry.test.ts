import { describe, expect, it } from 'vitest'
import { clamp, distance, mapQuad, midpoint, rectangleCorners, scaleQuad, signedArea, turnAfter } from './geometry'

const square = rectangleCorners(40, 30, 100, 90)

describe('clamp', () => {
  it.each([
    [-1, 0],
    [4, 4],
    [11, 10],
  ])('keeps %d between 0 and 10', (value, expected) => {
    expect(clamp(value, 0, 10)).toBe(expected)
  })
})

describe('distance and midpoint', () => {
  it('measure between two points', () => {
    const from = { x: 1, y: 2 }
    const to = { x: 4, y: 6 }
    expect(distance(from, to)).toBe(5)
    expect(midpoint(from, to)).toEqual({ x: 2.5, y: 4 })
  })
})

describe('mapQuad', () => {
  it('gives each corner with its position, and keeps the order', () => {
    expect(mapQuad(square, (corner, index) => ({ x: corner.x, y: index }))).toEqual([
      { x: 40, y: 0 },
      { x: 100, y: 1 },
      { x: 100, y: 2 },
      { x: 40, y: 3 },
    ])
  })
})

describe('scaleQuad', () => {
  it('turns fractions of an image into its pixels', () => {
    expect(scaleQuad(rectangleCorners(0, 0.5, 1, 1), 200, 100)).toEqual(rectangleCorners(0, 50, 200, 100))
  })
})

describe('signedArea', () => {
  it('is positive when the corners go clockwise on screen', () => {
    expect(signedArea(square)).toBe(3600)
    expect(signedArea([...square].reverse())).toBe(-3600)
  })
})

describe('turnAfter', () => {
  it('is positive at every corner of a convex shape that goes clockwise', () => {
    expect(square.map((_, index) => turnAfter(square, index))).toEqual([3600, 3600, 3600, 3600])
  })

  it('is negative where the outline turns back', () => {
    const [topLeft, topRight, , bottomLeft] = square
    const dented = [
      topLeft,
      topRight,
      { x: 50, y: 40 },
      bottomLeft,
    ] as const
    expect(dented.map((_, index) => Math.sign(turnAfter(dented, index)))).toEqual([1, -1, 1, 1])
  })
})
