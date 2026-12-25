import type { Drag, Gestures } from './gestures'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { attachGestures, localPoint } from './gestures'

function pointer(type: string, id: number, x: number, y: number, timeStamp = 0, button = 0, pointerType = 'touch') {
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    button,
    bubbles: true,
  }) as unknown as PointerEvent
  Object.defineProperties(event, {
    pointerId: { value: id },
    pointerType: { value: pointerType },
    timeStamp: { value: timeStamp },
  })
  return event
}

describe('localPoint', () => {
  it('measures from the top left corner of the element', () => {
    const element = document.createElement('div')
    element.getBoundingClientRect = () => ({ left: 10, top: 20 }) as DOMRect
    expect(localPoint(element, new MouseEvent('click', { clientX: 15, clientY: 60 }))).toEqual({ x: 5, y: 40 })
  })
})

describe('attachGestures', () => {
  let element: HTMLElement
  let gestures: Gestures
  const handlers = {
    onPan: vi.fn(),
    onZoom: vi.fn(),
    onDoubleTap: vi.fn(),
    onTap: vi.fn<(point: { x: number, y: number }) => boolean>(() => false),
    onDrag: vi.fn<() => Drag | null>(() => null),
  }
  const drag = {
    move: vi.fn(),
    end: vi.fn(),
    cancel: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    element = document.createElement('div')
    element.setPointerCapture = vi.fn()
    gestures = attachGestures(element, handlers)
    gestures.setWheelZoom(true)
  })

  afterEach(() => gestures.detach())

  it('pans with one pointer', () => {
    element.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    element.dispatchEvent(pointer('pointermove', 1, 25, 5))
    expect(handlers.onPan).toHaveBeenCalledWith(15, -5)
    expect(element.setPointerCapture).toHaveBeenCalledWith(1)
  })

  it('gives a drag to whoever wants it instead of panning, once it is too long for a tap', () => {
    handlers.onDrag.mockReturnValueOnce(drag)
    element.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    element.dispatchEvent(pointer('pointermove', 1, 13, 10))
    expect(drag.move).not.toHaveBeenCalled()
    element.dispatchEvent(pointer('pointermove', 1, 40, 30))
    element.dispatchEvent(pointer('pointerup', 1, 40, 30))
    expect(handlers.onDrag).toHaveBeenCalledWith({ x: 10, y: 10 })
    expect(drag.move).toHaveBeenCalledExactlyOnceWith({ x: 40, y: 30 })
    expect(drag.end).toHaveBeenCalledOnce()
    expect(drag.cancel).not.toHaveBeenCalled()
    expect(handlers.onPan).not.toHaveBeenCalled()
  })

  it('still takes a short drag for a tap', () => {
    handlers.onDrag.mockReturnValueOnce(drag)
    element.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    element.dispatchEvent(pointer('pointerup', 1, 12, 10))
    expect(handlers.onTap).toHaveBeenCalledOnce()
    expect(drag.end).not.toHaveBeenCalled()
  })

  it('cancels a drag that becomes a pinch, or that the browser takes over', () => {
    handlers.onDrag.mockReturnValueOnce(drag)
    element.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    element.dispatchEvent(pointer('pointermove', 1, 40, 10))
    element.dispatchEvent(pointer('pointerdown', 2, 100, 10))
    expect(drag.cancel).toHaveBeenCalledOnce()
    element.dispatchEvent(pointer('pointermove', 2, 130, 10))
    expect(handlers.onZoom).toHaveBeenCalledOnce()
    element.dispatchEvent(pointer('pointerup', 2, 130, 10))
    element.dispatchEvent(pointer('pointerup', 1, 40, 10))
    expect(drag.end).not.toHaveBeenCalled()

    handlers.onDrag.mockReturnValueOnce(drag)
    element.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    element.dispatchEvent(pointer('pointermove', 1, 40, 10))
    element.dispatchEvent(pointer('pointercancel', 1, 40, 10))
    expect(drag.cancel).toHaveBeenCalledTimes(2)
  })

  it('ignores movement without a press, and the other mouse buttons', () => {
    element.dispatchEvent(pointer('pointermove', 1, 25, 5))
    element.dispatchEvent(pointer('pointerdown', 2, 10, 10, 0, 2, 'mouse'))
    element.dispatchEvent(pointer('pointermove', 2, 20, 20))
    expect(handlers.onPan).not.toHaveBeenCalled()
  })

  it('zooms by the change of distance between two pointers, around their center', () => {
    element.dispatchEvent(pointer('pointerdown', 1, 0, 0))
    element.dispatchEvent(pointer('pointerdown', 2, 100, 0))
    element.dispatchEvent(pointer('pointermove', 2, 200, 0))
    expect(handlers.onZoom).toHaveBeenCalledWith(2, { x: 100, y: 0 })
  })

  it('recognizes a double tap, and not a slow or distant one', () => {
    element.dispatchEvent(pointer('pointerdown', 1, 50, 50, 0))
    element.dispatchEvent(pointer('pointerup', 1, 50, 50, 10))
    element.dispatchEvent(pointer('pointerdown', 1, 52, 50, 100))
    element.dispatchEvent(pointer('pointerup', 1, 52, 50, 110))
    expect(handlers.onDoubleTap).toHaveBeenCalledWith({ x: 52, y: 50 })

    handlers.onDoubleTap.mockClear()
    element.dispatchEvent(pointer('pointerdown', 1, 50, 50, 1000))
    element.dispatchEvent(pointer('pointerup', 1, 50, 50, 1010))
    element.dispatchEvent(pointer('pointerdown', 1, 50, 50, 2000))
    element.dispatchEvent(pointer('pointerup', 1, 50, 50, 2010))
    expect(handlers.onDoubleTap).not.toHaveBeenCalled()
  })

  it('does not take a drag for a tap', () => {
    element.dispatchEvent(pointer('pointerdown', 1, 0, 0, 0))
    element.dispatchEvent(pointer('pointermove', 1, 50, 0, 5))
    element.dispatchEvent(pointer('pointerup', 1, 50, 0, 10))
    element.dispatchEvent(pointer('pointerdown', 1, 50, 0, 50))
    element.dispatchEvent(pointer('pointerup', 1, 50, 0, 60))
    expect(handlers.onDoubleTap).not.toHaveBeenCalled()
    expect(handlers.onTap).toHaveBeenCalledOnce()
  })

  it('reports each tap, and leaves out of a double tap one that was used', () => {
    handlers.onTap.mockReturnValueOnce(true)
    element.dispatchEvent(pointer('pointerdown', 1, 50, 50, 0))
    element.dispatchEvent(pointer('pointerup', 1, 50, 50, 10))
    expect(handlers.onTap).toHaveBeenLastCalledWith({ x: 50, y: 50 })
    element.dispatchEvent(pointer('pointerdown', 1, 50, 50, 100))
    element.dispatchEvent(pointer('pointerup', 1, 50, 50, 110))
    expect(handlers.onDoubleTap).not.toHaveBeenCalled()
    expect(handlers.onTap).toHaveBeenCalledTimes(2)
  })

  it('forgets a pointer when the browser takes it over to scroll', () => {
    element.dispatchEvent(pointer('pointerdown', 1, 0, 0))
    element.dispatchEvent(pointer('pointercancel', 1, 0, 0))
    element.dispatchEvent(pointer('pointermove', 1, 50, 50))
    expect(handlers.onPan).not.toHaveBeenCalled()
  })

  it('zooms with the wheel and stops the page from scrolling', () => {
    const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true })
    Object.defineProperties(event, {
      clientX: { value: 5 },
      clientY: { value: 6 },
    })
    element.dispatchEvent(event)
    expect(handlers.onZoom.mock.calls[0]![0]).toBeCloseTo(Math.exp(0.2))
    expect(handlers.onZoom.mock.calls[0]![1]).toEqual({ x: 5, y: 6 })
    expect(event.defaultPrevented).toBe(true)
  })

  it('leaves the wheel to the page when wheelZoom is off, with no listener to slow its scroll', () => {
    const removeEventListener = vi.spyOn(element, 'removeEventListener')
    gestures.setWheelZoom(false)
    const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true })
    element.dispatchEvent(event)
    expect(handlers.onZoom).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    expect(removeEventListener).toHaveBeenCalledWith('wheel', expect.any(Function))
  })

  it('listens to the wheel only once it is asked to', () => {
    const fresh = document.createElement('div')
    const addEventListener = vi.spyOn(fresh, 'addEventListener')
    const { setWheelZoom, detach } = attachGestures(fresh, handlers)
    expect(addEventListener).not.toHaveBeenCalledWith('wheel', expect.anything(), expect.anything())

    setWheelZoom(true)
    setWheelZoom(true)
    expect(addEventListener.mock.calls.filter(([type]) => type === 'wheel')).toEqual([
      [
        'wheel',
        expect.any(Function),
        { passive: false },
      ],
    ])
    detach()
  })

  it('stops listening once detached', () => {
    gestures.detach()
    element.dispatchEvent(pointer('pointerdown', 1, 0, 0))
    element.dispatchEvent(pointer('pointermove', 1, 50, 50))
    element.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    expect(handlers.onPan).not.toHaveBeenCalled()
    expect(handlers.onZoom).not.toHaveBeenCalled()
  })
})
