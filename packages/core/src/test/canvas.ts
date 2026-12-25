import type { Mocked } from 'vitest'
import { vi } from 'vitest'

/** A 2D context whose methods are mocks. */
export type CanvasMocks = Mocked<CanvasRenderingContext2D>

/**
 * A 2D context, which happy-dom lacks. It takes any call, and records it in the mock of the method. It measures each
 * letter of a text as half the size of the font.
 */
export function recordingContext(): CanvasMocks {
  const context: Record<string | symbol, unknown> = {
    canvas: document.createElement('canvas'),
    font: '10px sans-serif',
    measureText: vi.fn((text: string) => ({ width: text.length * Number(/([\d.]+)px/.exec(String(context.font))![1]) / 2 })),
  }
  return new Proxy(context, {
    get: (target, name) => {
      target[name] ??= vi.fn()
      return target[name]
    },
  }) as unknown as CanvasMocks
}

/**
 * Gives every canvas the same `recordingContext()`, and replaces `ImageData`. `read` gives the pixels that
 * `getImageData` returns, transparent black by default. Restore it with `vi.restoreAllMocks()` and `vi.unstubAllGlobals()`.
 */
export function stubCanvas(read = (width: number, height: number) => new Uint8ClampedArray(width * height * 4)): CanvasMocks {
  vi.stubGlobal('ImageData', class {
    constructor(readonly data: Uint8ClampedArray, readonly width: number, readonly height: number) {}
  })
  const context = recordingContext()
  context.getImageData.mockImplementation((_x, _y, width, height) => new ImageData(read(width, height), width, height))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  return context
}
