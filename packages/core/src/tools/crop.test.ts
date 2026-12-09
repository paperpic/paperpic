import type { ToolContext, ToolHost } from './types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toolHost } from '../test/tool-host'
import { cropTool } from './crop'

const frame = { width: 1000, height: 500 }

describe('crop tool', () => {
  let host: ToolHost

  const handles = () => [
    ...host.layer.querySelectorAll<HTMLButtonElement>('.paperpic-handle'),
  ]
  const press = (handle: Element, key: string) => {
    handle.dispatchEvent(new KeyboardEvent('keydown', {
      key,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    }))
  }

  beforeEach(() => {
    host = toolHost(frame)
    document.body.replaceChildren(host.layer)
  })

  it('opens itself from its button', () => {
    const context = {
      openTool: vi.fn(),
    } as unknown as ToolContext
    cropTool.actions[0]!.run(context)
    expect(context.openTool).toHaveBeenCalledWith('crop')
  })

  it('gives a rectangle as fractions of the image', () => {
    const session = cropTool.activate!(host)
    expect(session.confirm()).toEqual({
      type: 'crop',
      rect: {
        x: 0.1,
        y: 0.1,
        width: 0.8,
        height: 0.8,
      },
    })
  })

  it('gives nothing when the selection is the whole image', () => {
    const session = cropTool.activate!(host)
    for (const [index, [x, y]] of [
      [0, 0],
      [1000, 0],
      [1000, 500],
      [0, 500],
    ].entries()) {
      for (let times = 0; times < 20; times++) {
        press(handles()[index]!, x === 0
          ? 'ArrowLeft'
          : 'ArrowRight')
        press(handles()[index]!, y === 0
          ? 'ArrowUp'
          : 'ArrowDown')
      }
    }
    expect(session.confirm()).toBeNull()
  })

  describe('sides', () => {
    const pointer = (type: string, clientX: number, clientY: number) => Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY }), {
      pointerId: 1,
      pointerType: 'mouse',
    })
    const side = (name: string) => host.layer.querySelector<HTMLButtonElement>(`[data-paperpic-control="${name}"]`)!
    const rect = (session: ReturnType<NonNullable<typeof cropTool.activate>>) => {
      const operation = session.confirm()
      return operation?.type === 'crop'
        ? operation.rect
        : null
    }

    beforeEach(() => {
      HTMLElement.prototype.setPointerCapture = vi.fn()
    })

    it('has a handle in the middle of each side, after the corners in the order of the focus', () => {
      cropTool.activate!(host)
      expect(handles().map(handle => handle.dataset.paperpicControl)).toEqual([
        'cornerTopLeft',
        'cornerTopRight',
        'cornerBottomRight',
        'cornerBottomLeft',
        'sideTop',
        'sideRight',
        'sideBottom',
        'sideLeft',
      ])
      expect(handles().slice(4).map(({ style }) => [style.left, style.top])).toEqual([
        ['500px', '50px'],
        ['900px', '250px'],
        ['500px', '450px'],
        ['100px', '250px'],
      ])
    })

    it('moves one side alone, even when the pointer drifts along it', () => {
      const session = cropTool.activate!(host)
      side('sideTop').dispatchEvent(pointer('pointerdown', 500, 50))
      side('sideTop').dispatchEvent(pointer('pointermove', 560, 150))
      side('sideTop').dispatchEvent(pointer('pointerup', 560, 150))
      expect(rect(session)).toEqual({
        x: 0.1,
        y: 0.3,
        width: 0.8,
        height: 0.6,
      })

      side('sideLeft').dispatchEvent(pointer('pointerdown', 100, 300))
      side('sideLeft').dispatchEvent(pointer('pointermove', 200, 260))
      side('sideLeft').dispatchEvent(pointer('pointerup', 200, 260))
      expect(rect(session)).toEqual({
        x: 0.2,
        y: 0.3,
        width: 0.7,
        height: 0.6,
      })
    })

    it('never passes the opposite side', () => {
      const session = cropTool.activate!(host)
      side('sideRight').dispatchEvent(pointer('pointerdown', 900, 250))
      side('sideRight').dispatchEvent(pointer('pointermove', 0, 250))
      side('sideRight').dispatchEvent(pointer('pointerup', 0, 250))
      expect(rect(session)).toEqual({
        x: 0.1,
        y: 0.1,
        width: 16 / frame.width,
        height: 0.8,
      })
    })

    it('moves with the arrow keys across the side, and not along it', () => {
      const session = cropTool.activate!(host)
      press(side('sideBottom'), 'ArrowUp')
      press(side('sideBottom'), 'ArrowLeft')
      expect(rect(session)).toEqual({
        x: 0.1,
        y: 0.1,
        width: 0.8,
        height: 0.78,
      })
    })

    // On these images the selection starts smaller than the minimum of 16 pixels across the side that stays
    it.each([
      { width: 1000, height: 18 },
      { width: 1000, height: 10 },
    ])('keeps the other axis on an image $width by $height', (small) => {
      host = toolHost(small)
      document.body.replaceChildren(host.layer)
      const session = cropTool.activate!(host)
      const before = rect(session)!
      press(side('sideRight'), 'ArrowLeft')
      const after = rect(session)!
      expect(after.y).toBe(before.y)
      expect(after.height).toBe(before.height)
      expect(after.width).toBeCloseTo(before.width - 10 / small.width)
    })

    it('stays inside an image narrower than the minimum', () => {
      host = toolHost({ width: 10, height: 500 })
      document.body.replaceChildren(host.layer)
      const session = cropTool.activate!(host)
      press(side('sideLeft'), 'ArrowRight')
      expect(rect(session)!.x).toBe(0)
    })
  })
})
