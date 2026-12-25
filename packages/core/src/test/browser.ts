import type { Size } from '../processing/types'
import { onTestFinished, vi } from 'vitest'

/** An image that the viewer asked for, which waits for the test to finish its decoding. */
interface PendingImage {
  image: { src: string }
  reject: (reason: Error) => void
  resolve: () => void
}

/** The images that the viewer asked for, in order. */
export const images: PendingImage[] = []
/** The elements that the viewer asked a `ResizeObserver` to watch. */
export const observed: Element[] = []
/** The `disconnect()` of every `ResizeObserver`. */
export const disconnect = vi.fn<ResizeObserver['disconnect']>()
/** Stands in for `URL.revokeObjectURL()`. */
export const revoke = vi.fn<typeof URL.revokeObjectURL>()

const frames = new Map<number, FrameRequestCallback>()
let reportResize: () => void

/**
 * Replaces what a viewer needs and happy-dom lacks: images that decode, sizes, animation frames, a `ResizeObserver` and
 * the addresses of blobs. Every image is 600 by 250 and every element 300 by 150. The globals come back when the test
 * ends.
 */
export function stubBrowser(): void {
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  images.length = 0
  observed.length = 0
  disconnect.mockClear()
  revoke.mockClear()
  stubImages({ width: 600, height: 250 })
  stubFrames()
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) {
      reportResize = callback
    }

    observe(element: Element) {
      observed.push(element)
    }

    disconnect = disconnect
  })
  URL.createObjectURL = () => 'blob:fake'
  URL.revokeObjectURL = revoke
  reportResize = () => {}
  resize({ width: 300, height: 150 })
}

/** Gives this size to the images that the viewer asks for from now on. */
export function stubImages({ width, height }: Size): void {
  vi.stubGlobal('Image', class {
    src = ''
    naturalWidth = width
    naturalHeight = height
    decode() {
      return new Promise<void>((resolve, reject) => {
        images.push({ image: this, resolve, reject })
      })
    }
  })
}

/** Makes the animation frames wait for `runFrames()`. */
export function stubFrames(): void {
  frames.clear()
  let last = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    last++
    frames.set(last, callback)
    return last
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
}

/** Runs the frames that wait, as the browser would before the next paint. */
export function runFrames(): void {
  const pending = [
    ...frames.values(),
  ]
  frames.clear()
  for (const callback of pending) {
    callback(performance.now())
  }
}

/** Gives every element this size, and tells the viewer, as the browser does after a change of the layout. */
export function resize({ width, height }: Size): void {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: width })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: height })
  reportResize()
}

/** Lets the promises that are ready settle, and the ones that follow them. */
export async function flush(): Promise<void> {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve()
  }
}

/** Decodes an image that the viewer waits for, the last one by default. */
export async function finishLoading(index = images.length - 1): Promise<void> {
  images[index]!.resolve()
  await flush()
}
