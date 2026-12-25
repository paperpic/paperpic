import { describe, expect, it } from 'vitest'
import { boxAxes, boxCorners, boxOf } from '../processing/box'
import { rectangleCorners } from '../processing/geometry'
import { constrainToConvex, constrainToRectangle, constrainToTurnedRectangle, rectangleBetween } from './constraints'

const frame = { width: 1000, height: 500 }

describe('constrainToRectangle', () => {
  const corners = rectangleCorners(100, 100, 300, 300)

  it('moves the two neighbours of a corner', () => {
    expect(constrainToRectangle(corners, 0, { x: 50, y: 60 }, frame)).toEqual(rectangleCorners(50, 60, 300, 300))
    expect(constrainToRectangle(corners, 2, { x: 400, y: 450 }, frame)).toEqual(rectangleCorners(100, 100, 400, 450))
    expect(constrainToRectangle(corners, 1, { x: 400, y: 60 }, frame)).toEqual(rectangleCorners(100, 60, 400, 300))
    expect(constrainToRectangle(corners, 3, { x: 50, y: 450 }, frame)).toEqual(rectangleCorners(50, 100, 300, 450))
  })

  it('stays inside the frame', () => {
    expect(constrainToRectangle(corners, 0, { x: -50, y: -60 }, frame)).toEqual(rectangleCorners(0, 0, 300, 300))
    expect(constrainToRectangle(corners, 2, { x: 5000, y: 5000 }, frame)).toEqual(rectangleCorners(100, 100, 1000, 500))
  })

  it('never turns inside out', () => {
    expect(constrainToRectangle(corners, 0, { x: 900, y: 450 }, frame)).toEqual(rectangleCorners(284, 284, 300, 300))
  })
})

describe('constrainToConvex', () => {
  const corners = rectangleCorners(100, 100, 300, 300)

  it('moves only that corner', () => {
    expect(constrainToConvex(corners, 0, { x: 50, y: 60 }, frame)).toEqual([
      { x: 50, y: 60 },
      corners[1],
      corners[2],
      corners[3],
    ])
  })

  it('stays inside the frame', () => {
    expect(constrainToConvex(corners, 2, { x: 5000, y: -90 }, frame)[2]).toEqual({ x: 1000, y: 300 })
  })

  it('never crosses, and slides along the side that still allows it', () => {
    // Past the opposite side in x only: y still applies
    expect(constrainToConvex(corners, 0, { x: 700, y: 60 }, frame)[0]).toEqual({ x: 100, y: 60 })
  })

  it('stays where it was when nothing allows the move', () => {
    expect(constrainToConvex(corners, 0, { x: 700, y: 700 }, frame)).toBe(corners)
  })

  it('never leaves a concave shape', () => {
    // Inside the triangle of the other three corners. It slides along the top side instead
    expect(constrainToConvex(corners, 0, { x: 280, y: 280 }, frame)[0]).toEqual({ x: 280, y: 100 })
  })
})

describe('constrainToTurnedRectangle', () => {
  const turned = boxCorners({
    center: { x: 500, y: 250 },
    width: 200,
    height: 100,
    angle: Math.PI / 6,
  })

  it.each([
    ['top left', 0, -1, -1],
    ['top right', 1, 1, -1],
    ['bottom right', 2, 1, 1],
    ['bottom left', 3, -1, 1],
  ])('resizes along the turned sides from the %s corner, and the opposite one stays', (_, index, sideX, sideY) => {
    const { across, down } = boxAxes(Math.PI / 6)
    const corner = turned[index]!
    const opposite = (index + 2) % 4
    const resized = constrainToTurnedRectangle(turned, index, {
      x: corner.x + across.x * sideX * 50 + down.x * sideY * 20,
      y: corner.y + across.y * sideX * 50 + down.y * sideY * 20,
    }, frame)
    const box = boxOf(resized)
    expect(resized[opposite]!.x).toBeCloseTo(turned[opposite]!.x)
    expect(resized[opposite]!.y).toBeCloseTo(turned[opposite]!.y)
    expect(box.angle).toBeCloseTo(Math.PI / 6)
    expect(box.width).toBeCloseTo(250)
    expect(box.height).toBeCloseTo(120)
  })

  it('never turns inside out, and keeps the smallest size', () => {
    const box = boxOf(constrainToTurnedRectangle(turned, 2, turned[0], frame))
    expect(box.width).toBeCloseTo(16)
    expect(box.height).toBeCloseTo(16)
    expect(box.angle).toBeCloseTo(Math.PI / 6)
  })

  it('keeps the dragged corner inside the image', () => {
    const level = rectangleCorners(100, 100, 300, 200)
    expect(constrainToTurnedRectangle(level, 2, { x: 5000, y: 5000 }, frame)[2]).toEqual({ x: 1000, y: 500 })
  })
})

describe('rectangleBetween', () => {
  it('goes between two points, whichever comes first', () => {
    const drawn = rectangleCorners(200, 100, 600, 400)
    expect(rectangleBetween({ x: 200, y: 100 }, { x: 600, y: 400 }, frame)).toEqual(drawn)
    expect(rectangleBetween({ x: 600, y: 400 }, { x: 200, y: 100 }, frame)).toEqual(drawn)
    expect(rectangleBetween({ x: 600, y: 100 }, { x: 200, y: 400 }, frame)).toEqual(drawn)
  })

  it('stays inside the frame', () => {
    expect(rectangleBetween({ x: -50, y: 100 }, { x: 5000, y: 5000 }, frame)).toEqual(rectangleCorners(0, 100, 1000, 500))
  })

  it('is never too small, and grows the way the user draws', () => {
    expect(rectangleBetween({ x: 500, y: 250 }, { x: 504, y: 254 }, frame)).toEqual(rectangleCorners(500, 250, 516, 266))
    expect(rectangleBetween({ x: 500, y: 250 }, { x: 496, y: 246 }, frame)).toEqual(rectangleCorners(484, 234, 500, 250))
    expect(rectangleBetween({ x: 1000, y: 500 }, { x: 1000, y: 500 }, frame)).toEqual(rectangleCorners(984, 484, 1000, 500))
  })

  it('fits an image smaller than the smallest selection', () => {
    expect(rectangleBetween({ x: 2, y: 2 }, { x: 3, y: 3 }, { width: 10, height: 10 })).toEqual(rectangleCorners(0, 0, 10, 10))
  })
})
