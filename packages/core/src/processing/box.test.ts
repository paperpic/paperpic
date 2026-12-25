import type { Quad } from './types'
import { describe, expect, it } from 'vitest'
import { boxAxes, boxCorners, boxOf } from './box'
import { rectangleCorners } from './geometry'

const box = {
  center: { x: 200, y: 100 },
  width: 120,
  height: 40,
}

function rounded(corners: Quad): number[][] {
  return corners.map(({ x, y }) => [
    Math.round(x),
    Math.round(y),
  ])
}

describe('boxCorners', () => {
  it('goes clockwise from the top left corner', () => {
    expect(boxCorners({ ...box, angle: 0 })).toEqual(rectangleCorners(140, 80, 260, 120))
  })

  it('turns clockwise around the center, and the corners keep their order', () => {
    expect(rounded(boxCorners({ ...box, angle: Math.PI / 2 }))).toEqual([
      [220, 40],
      [220, 160],
      [180, 160],
      [180, 40],
    ])
  })
})

describe('boxOf', () => {
  it.each([
    0,
    30,
    90,
    135,
    -60,
  ])('reads back a box turned %d degrees', (degrees) => {
    const angle = degrees * Math.PI / 180
    const read = boxOf(boxCorners({ ...box, angle }))
    expect(read.center.x).toBeCloseTo(box.center.x)
    expect(read.center.y).toBeCloseTo(box.center.y)
    expect(read.width).toBeCloseTo(box.width)
    expect(read.height).toBeCloseTo(box.height)
    expect(read.angle).toBeCloseTo(angle)
  })
})

describe('boxAxes', () => {
  it('points along the top side and down the left side', () => {
    const { across, down } = boxAxes(Math.PI / 6)
    const [topLeft, topRight, , bottomLeft] = boxCorners({ ...box, angle: Math.PI / 6 })
    expect(topLeft.x + across.x * box.width).toBeCloseTo(topRight.x)
    expect(topLeft.y + across.y * box.width).toBeCloseTo(topRight.y)
    expect(topLeft.x + down.x * box.height).toBeCloseTo(bottomLeft.x)
    expect(topLeft.y + down.y * box.height).toBeCloseTo(bottomLeft.y)
  })
})
