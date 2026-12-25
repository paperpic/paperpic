import type { ViewPoint } from '../state/view'
import { beforeEach, describe, expect, it } from 'vitest'
import { rectangleCorners } from '../processing/geometry'
import { dimOutside, outlineSelection, strokeOverlay, tracePath } from './overlay'

/** What the context was told, in order. */
let calls: string[]
let context: CanvasRenderingContext2D

beforeEach(() => {
  calls = []
  const recorder = {
    fillStyle: '',
    lineWidth: 0,
    strokeStyle: '',
    beginPath: () => calls.push('begin'),
    moveTo: (x: number, y: number) => calls.push(`move ${x},${y}`),
    lineTo: (x: number, y: number) => calls.push(`line ${x},${y}`),
    closePath: () => calls.push('close'),
    fill: (rule: CanvasFillRule) => calls.push(`fill ${rule} ${recorder.fillStyle}`),
    stroke: () => calls.push(`stroke ${recorder.lineWidth} ${recorder.strokeStyle}`),
  }
  context = recorder as unknown as CanvasRenderingContext2D
})

function traced([first, ...rest]: readonly ViewPoint[]): string[] {
  return [
    `move ${first!.x},${first!.y}`,
    ...rest.map(({ x, y }) => `line ${x},${y}`),
    'close',
  ]
}

const selection = rectangleCorners(20, 10, 60, 40)

describe('tracePath', () => {
  it('adds a closed shape to the path in progress', () => {
    tracePath(context, selection)
    expect(calls).toEqual([
      'move 20,10',
      'line 60,10',
      'line 60,40',
      'line 20,40',
      'close',
    ])
  })
})

describe('strokeOverlay', () => {
  it('strokes a shadow twice as wide under the line', () => {
    strokeOverlay(context, 2)
    expect(calls).toEqual([
      'stroke 4 rgb(0 0 0 / 60%)',
      'stroke 2 #fff',
    ])
  })
})

describe('outlineSelection', () => {
  it('starts a path of its own, so nothing else gets a line', () => {
    outlineSelection(context, selection)
    expect(calls).toEqual([
      'begin',
      ...traced(selection),
      'stroke 3 rgb(0 0 0 / 60%)',
      'stroke 1.5 #fff',
    ])
  })
})

describe('dimOutside', () => {
  it('fills between the frame and the selection, and then outlines the selection alone', () => {
    const frame = rectangleCorners(0, 0, 100, 50)
    dimOutside(context, frame, selection)
    expect(calls).toEqual([
      'begin',
      ...traced(frame),
      ...traced(selection),
      'fill evenodd rgb(0 0 0 / 50%)',
      'begin',
      ...traced(selection),
      'stroke 3 rgb(0 0 0 / 60%)',
      'stroke 1.5 #fff',
    ])
  })
})
