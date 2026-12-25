import type { PerspectiveStep, PipelineStep } from '../pipeline/steps'
import type { Quad } from '../processing/types'
import type { ToolHost } from './types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { photoFrame } from '../pipeline/photo-frame'
import { planRead, resultSize } from '../pipeline/read-plan'
import { applySteps } from '../pipeline/steps'
import { cropPixels } from '../processing/crop'
import { rectangleCorners, scaleQuad } from '../processing/geometry'
import { estimateAspectRatio } from '../processing/homography'
import { toolHost } from '../test/tool-host'
import { perspectiveTool } from './perspective'

const frame = { width: 1000, height: 500 }

/** Marks each pixel with its position, so a wrong sample shows in the values. */
function gradient(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set([x * 4, y * 4, 0, 255], (y * width + x) * 4)
    }
  }
  return { data, width, height }
}

const insideHalf: PerspectiveStep = {
  type: 'perspective',
  quad: [
    { x: 0.5, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 0.5 },
    { x: 0.5, y: 0.5 },
  ],
  aspectRatio: 2,
}

describe('applySteps with a perspective change', () => {
  it('gives the proportions asked for, with about the same number of pixels', () => {
    const result = applySteps(gradient(40, 20), [insideHalf])
    expect(result.width / result.height).toBeCloseTo(2, 1)
    expect(result.width * result.height).toBeGreaterThan(190)
    expect(result.width * result.height).toBeLessThan(210)
  })

  it('samples the area inside the corners', () => {
    const result = applySteps(gradient(40, 20), [
      { ...insideHalf, aspectRatio: 2 },
    ])
    // The first pixel comes from the top left corner of the selection
    expect(result.data[0]).toBe(80)
    expect(result.data[1]).toBe(0)
  })
})

describe('planRead with a perspective change', () => {
  const image = { width: 1000, height: 500 }

  it('reads only the area around the corners', () => {
    const plan = planRead(image, [insideHalf])
    expect(plan.region).toEqual({
      x: 500,
      y: 0,
      width: 500,
      height: 250,
    })
    expect(plan.steps).toHaveLength(1)
    expect((plan.steps[0] as PerspectiveStep).quad).toEqual(rectangleCorners(0, 0, 1, 1))
  })

  it('leaves the steps after it in place, and stops joining crops there', () => {
    const crop: PipelineStep = {
      type: 'crop',
      rect: { x: 0, y: 0, width: 0.5, height: 0.5 },
    }
    const plan = planRead(image, [crop, insideHalf, crop])
    expect(plan.region).toEqual({
      x: 250,
      y: 0,
      width: 250,
      height: 125,
    })
    expect(plan.steps.map(({ type }) => type)).toEqual(['perspective', 'crop'])
  })

  it('keeps an earlier rotation before it, and reads the right part of the photo', () => {
    const plan = planRead(image, [
      { type: 'rotate', rotation: 90 },
      insideHalf,
    ])
    // A clockwise turn sends (x, y) to (500 - y, x), so the top right of the frame is the top left of the image
    expect(plan.region).toEqual({ x: 0, y: 0, width: 500, height: 250 })
    expect(plan.steps.map(({ type }) => type)).toEqual(['rotate', 'perspective'])
  })

  it('gives the same result as running the steps one by one', () => {
    const source = gradient(40, 20)
    const steps: PipelineStep[] = [
      { type: 'rotate', rotation: 90 },
      {
        type: 'perspective',
        quad: [
          { x: 0.25, y: 0.25 },
          { x: 0.75, y: 0.25 },
          { x: 0.75, y: 0.75 },
          { x: 0.25, y: 0.75 },
        ],
        aspectRatio: 0.5,
      },
    ]
    const expected = applySteps(source, steps)

    const { region, steps: remaining } = planRead(source, steps)
    const read = cropPixels(source, {
      x: region.x / source.width,
      y: region.y / source.height,
      width: region.width / source.width,
      height: region.height / source.height,
    })
    const result = applySteps(read, remaining)

    expect([result.width, result.height]).toEqual([expected.width, expected.height])
    expect(resultSize(source, steps)).toEqual({ width: expected.width, height: expected.height })
    const difference = result.data.reduce((total, value, index) => total + Math.abs(value - expected.data[index]!), 0)
    expect(difference / result.data.length).toBeLessThan(4)
  })

  it('limits the longest side of the result, and not of the selection', () => {
    const tall = { ...insideHalf, aspectRatio: 0.25 }
    const full = resultSize(image, [tall])
    expect(full.height).toBeGreaterThan(full.width)

    const plan = planRead(image, [tall], { maxSide: full.height / 2 })
    expect(plan.width).toBe(250)
    expect(plan.height).toBe(125)
  })
})

describe('resultSize', () => {
  it('follows the steps after a perspective change', () => {
    const image = { width: 1000, height: 500 }
    const size = resultSize(image, [insideHalf])
    expect(size.width / size.height).toBeCloseTo(2, 2)
    expect(resultSize(image, [
      insideHalf,
      { type: 'rotate', rotation: 90 },
    ])).toEqual({ width: size.height, height: size.width })
  })
})

describe('photoFrame', () => {
  const image = { width: 1000, height: 500 }
  const crop: PipelineStep = {
    type: 'crop',
    rect: {
      x: 0.5,
      y: 0.2,
      width: 0.25,
      height: 0.5,
    },
  }

  it('is the image itself without edits', () => {
    expect(photoFrame(image, [])).toEqual({
      photo: image,
      origin: { x: 0, y: 0 },
    })
  })

  it('keeps the place of a crop', () => {
    expect(photoFrame(image, [crop])).toEqual({
      photo: image,
      origin: { x: 500, y: 100 },
    })
  })

  it('turns the photo with a rotation', () => {
    expect(photoFrame(image, [
      { type: 'rotate', rotation: 90 },
    ])).toEqual({
      photo: { width: 500, height: 1000 },
      origin: { x: 0, y: 0 },
    })
  })

  it('finds a crop after turning it', () => {
    // The crop covers x 500 to 750 and y 100 to 350. Turned clockwise, the point (x, y) goes to (500 - y, x)
    expect(photoFrame(image, [
      crop,
      { type: 'rotate', rotation: 90 },
    ])).toEqual({
      photo: { width: 500, height: 1000 },
      origin: { x: 150, y: 500 },
    })
    expect(photoFrame(image, [
      crop,
      { type: 'rotate', rotation: 180 },
    ])).toEqual({
      photo: image,
      origin: { x: 250, y: 150 },
    })
  })

  it('starts over after a perspective change', () => {
    const { photo, origin } = photoFrame(image, [crop, insideHalf])
    expect(origin).toEqual({ x: 0, y: 0 })
    expect(photo.width / photo.height).toBeCloseTo(2, 1)
  })

  it('estimates the same after a crop as before it', () => {
    const quad: Quad = [
      { x: 550, y: 120 },
      { x: 700, y: 130 },
      { x: 720, y: 330 },
      { x: 530, y: 320 },
    ]
    const whole = estimateAspectRatio(quad, image)
    const { photo, origin } = photoFrame(image, [crop])
    const relative = quad.map(({ x, y }) => ({ x: x - 500, y: y - 100 })) as unknown as Quad
    const moved = relative.map(({ x, y }) => ({ x: x + origin.x, y: y + origin.y })) as unknown as Quad
    expect(estimateAspectRatio(moved, photo)).toBeCloseTo(whole, 6)
  })
})

describe('perspective tool', () => {
  const host = (overrides: Partial<ToolHost> = {}) => toolHost(frame, overrides)

  it('gives the corners as fractions of the image', () => {
    const edit = perspectiveTool.activate!(host()).confirm() as PerspectiveStep
    expect(edit.type).toBe('perspective')
    expect(edit.quad[0].x).toBeCloseTo(0.1)
    expect(edit.quad[0].y).toBeCloseTo(0.1)
    expect(edit.quad[2].x).toBeCloseTo(0.9)
    expect(edit.quad[2].y).toBeCloseTo(0.9)
  })

  it('estimates the proportions when nobody says them', () => {
    const edit = perspectiveTool.activate!(host()).confirm() as PerspectiveStep
    const corners = scaleQuad(edit.quad, frame.width, frame.height)
    expect(edit.aspectRatio).toBeCloseTo(estimateAspectRatio(corners, frame))
  })

  it('uses the proportions the consumer knows', () => {
    const edit = perspectiveTool.activate!(host({
      aspectRatio: () => 0.7,
    })).confirm() as PerspectiveStep
    expect(edit.aspectRatio).toBe(0.7)
  })

  /** Opens the tool and places each corner with a tap, `null` leaving one where it starts. */
  const placed = (points: readonly ({ x: number, y: number } | null)[], overrides: Partial<ToolHost> = {}) => {
    const layer = document.createElement('div')
    const session = perspectiveTool.activate!(host({ layer, ...overrides }))
    const handles = [
      ...layer.querySelectorAll<HTMLButtonElement>('.paperpic-handle'),
    ]
    points.forEach((point, index) => {
      if (point) {
        handles[index]!.click()
        session.tap!(point)
      }
    })
    return { session, layer, handles }
  }

  const wholeFrame = [
    { x: 0, y: 0 },
    { x: 1000, y: 0 },
    { x: 1000, y: 500 },
    { x: 0, y: 500 },
  ]

  it('gives nothing when the corners are the corners of the image', () => {
    expect(placed(wholeFrame).session.confirm()).toBeNull()
  })

  it('can confirm only once a corner is off its start', () => {
    expect(placed([]).session.canConfirm!()).toBe(false)
    expect(placed([
      { x: 0, y: 0 },
    ]).session.canConfirm!()).toBe(true)
    expect(placed(wholeFrame).session.canConfirm!()).toBe(true)
  })

  it.each([
    ['a4', 297 / 210],
    ['letter', 11 / 8.5],
    ['card', 85.6 / 53.98],
  ] as const)('gives the proportions of %s, lying as the corners do, over the ones the consumer knows', (size, landscape) => {
    const edit = placed([
      { x: 90, y: 40 },
    ], {
      paperSize: () => size,
      aspectRatio: () => 0.5,
    }).session.confirm() as PerspectiveStep
    expect(edit.aspectRatio).toBeCloseTo(landscape)
  })

  it('stands the paper in portrait when the corners do', () => {
    const edit = placed([
      { x: 400, y: 0 },
      { x: 600, y: 0 },
      { x: 600, y: 500 },
      { x: 400, y: 500 },
    ], {
      paperSize: () => 'a4',
    }).session.confirm() as PerspectiveStep
    expect(edit.aspectRatio).toBeCloseTo(210 / 297)
  })

  it('gives the whole image the proportions of a paper size', () => {
    const edit = placed(wholeFrame, {
      paperSize: () => 'a4',
    }).session.confirm() as PerspectiveStep
    expect(edit.quad).toEqual(rectangleCorners(0, 0, 1, 1))
    expect(edit.aspectRatio).toBeCloseTo(297 / 210)
  })

  it('gives nothing for the whole image when it already has the proportions of the paper', () => {
    const a4 = { width: 2970, height: 2100 }
    const points = rectangleCorners(0, 0, a4.width, a4.height)
    expect(placed(points, {
      frameSize: () => a4,
      paperSize: () => 'a4',
      photoFrame: () => ({
        photo: a4,
        origin: { x: 0, y: 0 },
      }),
    }).session.confirm()).toBeNull()
  })

  it.each([
    [
      0,
      { x: 10, y: 0 },
    ],
    [
      0,
      { x: 0, y: 10 },
    ],
    [
      1,
      { x: 990, y: 0 },
    ],
    [
      1,
      { x: 1000, y: 10 },
    ],
    [
      2,
      { x: 990, y: 500 },
    ],
    [
      2,
      { x: 1000, y: 490 },
    ],
    [
      3,
      { x: 10, y: 500 },
    ],
    [
      3,
      { x: 0, y: 490 },
    ],
  ])('gives an edit when corner %i is off the corner of the image, at %o', (index, point) => {
    const points = wholeFrame.map((corner, position) => position === index
      ? point
      : corner)
    const edit = placed(points).session.confirm() as PerspectiveStep
    expect(edit.type).toBe('perspective')
    expect(edit.quad[index]).toEqual({ x: point.x / frame.width, y: point.y / frame.height })
  })

  describe('finding the document', () => {
    const sheet = [
      { x: 0.2, y: 0.1 },
      { x: 0.7, y: 0.2 },
      { x: 0.8, y: 0.9 },
      { x: 0.1, y: 1 },
    ] as const satisfies Quad
    const inFrame = scaleQuad(sheet, frame.width, frame.height)
    const found = 'Document found. Check its corners'

    // The slide of the corners is the editor's, and its tests cover it
    beforeEach(() => {
      vi.stubGlobal('matchMedia', () => ({ matches: false }))
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    /** Opens the tool with a search that ends when the test says so. */
    const searching = () => {
      let end: (corners: Quad | null) => void = () => {}
      let isWanted = () => false
      const overrides = {
        announce: vi.fn<ToolHost['announce']>(),
        selectionMoved: vi.fn<ToolHost['selectionMoved']>(),
        setHint: vi.fn<ToolHost['setHint']>(),
        findDocument: (wanted: () => boolean) => new Promise<Quad | null>((resolve) => {
          end = resolve
          isWanted = wanted
        }),
      }
      const opened = placed([], overrides)
      return {
        ...opened,
        ...overrides,
        wanted: () => isWanted(),
        finish: async (corners: Quad | null) => {
          end(corners)
          await Promise.resolve()
        },
      }
    }

    it('places the corners on it, and lets the user confirm them without moving any', async () => {
      const { session, handles, finish, announce, selectionMoved } = searching()
      expect(session.canConfirm!()).toBe(false)
      expect(session.hint!()).toBe('perspectiveHint')

      await finish(sheet)
      expect(handles.map(({ style }) => [style.left, style.top])).toEqual(inFrame.map(({ x, y }) => [`${x}px`, `${y}px`]))
      expect(session.canConfirm!()).toBe(true)
      expect(selectionMoved).toHaveBeenCalledOnce()
      expect(session.hint!()).toBe('perspectiveFound')
      expect(announce).toHaveBeenCalledExactlyOnceWith(found)
      expect((session.confirm() as PerspectiveStep).quad).toEqual(sheet)
    })

    it('leaves the corners where they start when it finds none', async () => {
      const { session, handles, finish, announce } = searching()
      await finish(null)
      expect(handles[0]!.style.left).toBe('100px')
      expect(session.canConfirm!()).toBe(false)
      expect(session.hint!()).toBe('perspectiveHint')
      expect(announce).not.toHaveBeenCalled()
    })

    it('leaves alone the corners that the user is already placing', async () => {
      const { session, handles, finish, announce } = searching()
      handles[0]!.click()
      session.tap!({ x: 10, y: 10 })
      announce.mockClear()
      await finish(sheet)
      expect([handles[0]!.style.left, handles[1]!.style.left]).toEqual(['10px', '900px'])
      expect(announce).not.toHaveBeenCalled()
    })

    it('ignores a search that ends once the tool is closed', async () => {
      const { session, finish, announce, selectionMoved } = searching()
      session.deactivate()
      await finish(sheet)
      expect(announce).not.toHaveBeenCalled()
      expect(selectionMoved).not.toHaveBeenCalled()
    })

    it('wants the document until the tool closes', () => {
      const { session, wanted } = searching()
      expect(wanted()).toBe(true)
      session.deactivate()
      expect(wanted()).toBe(false)
    })

    it('wants the document until the user touches a corner', () => {
      const { handles, wanted } = searching()
      handles[0]!.focus()
      expect(wanted()).toBe(true)
      handles[0]!.click()
      expect(wanted()).toBe(false)
    })

    it('can still confirm when the user puts the corners back where they started', async () => {
      const { session, handles, finish } = searching()
      await finish(sheet)
      ;[
        { x: 100, y: 50 },
        { x: 900, y: 50 },
        { x: 900, y: 450 },
        { x: 100, y: 450 },
      ].forEach((point, index) => {
        handles[index]!.click()
        session.tap!(point)
      })
      expect(session.canConfirm!()).toBe(true)
    })

    it('brings back its hint after the one of a pressed corner', async () => {
      const { session, handles, finish, setHint } = searching()
      handles[0]!.focus()
      await finish(sheet)
      handles[0]!.click()
      expect(setHint).toHaveBeenLastCalledWith('Top left corner: tap where it goes')
      handles[0]!.click()
      expect(setHint).toHaveBeenLastCalledWith(null)
      expect(session.hint!()).toBe('perspectiveFound')
    })
  })

  it('opens from its button', () => {
    const context = {
      addOperation: vi.fn(),
      openTool: vi.fn(),
    }
    perspectiveTool.actions[0]!.run(context)
    expect(context.openTool).toHaveBeenCalledWith('perspective')
    expect(context.addOperation).not.toHaveBeenCalled()
  })

  it('draws the image and its corners over it', () => {
    const context = {
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
    }
    placed([]).session.drawOverlay(context as unknown as CanvasRenderingContext2D)
    // The frame and the corners, which start inside it, for the shade outside, then the corners again for their outline
    expect(context.moveTo.mock.calls).toEqual([
      [0, 0],
      [100, 50],
      [100, 50],
    ])
  })

  it('passes taps, Esc, zoom and closing to its corners', () => {
    const { session, layer, handles } = placed([])
    expect(session.tap!({ x: 10, y: 10 })).toBe(false)
    expect(session.escape!()).toBe(false)
    expect(session.anchor!()).toBeNull()

    handles[1]!.click()
    expect(session.anchor!()).toEqual({ x: 900, y: 50 })
    expect(session.escape!()).toBe(true)
    expect(handles[1]!.getAttribute('aria-pressed')).toBe('false')

    session.update()
    session.focus()
    session.deactivate()
    expect(layer.querySelectorAll('.paperpic-handle')).toHaveLength(0)
  })

  it('estimates with the place of the image in the photo', () => {
    const photo = { width: 4000, height: 3000 }
    const edit = perspectiveTool.activate!(host({
      photoFrame: () => ({
        photo,
        origin: { x: 3000, y: 100 },
      }),
    })).confirm() as PerspectiveStep
    const moved = scaleQuad(edit.quad, frame.width, frame.height).map(({ x, y }) => ({ x: x + 3000, y: y + 100 })) as unknown as Quad
    expect(edit.aspectRatio).toBeCloseTo(estimateAspectRatio(moved, photo))
  })
})
