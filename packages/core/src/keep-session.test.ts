import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PaperPic } from './index'

const mocks = vi.hoisted(() => ({
  exportImage: vi.fn(),
  findDocument: vi.fn(),
  renderPreview: vi.fn(),
}))

vi.mock('./pipeline/export', async importOriginal => ({
  ...await importOriginal<typeof import('./pipeline/export')>(),
  exportImage: mocks.exportImage,
}))
vi.mock('./pipeline/detection', () => ({ findDocument: mocks.findDocument }))
vi.mock('./pipeline/preview', () => ({ renderPreview: mocks.renderPreview }))

let images: { resolve: () => void }[]
let frames: Map<number, FrameRequestCallback>

async function flush() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve()
  }
}

async function finishLoading() {
  images.at(-1)!.resolve()
  await flush()
}

const exported = {
  blob: new Blob(['x'], { type: 'image/jpeg' }),
  width: 250,
  height: 600,
  type: 'image/jpeg',
}

describe('keepSession', () => {
  let container: HTMLElement
  let pic: PaperPic

  beforeEach(async () => {
    images = []
    mocks.exportImage.mockReset()
    mocks.exportImage.mockResolvedValue(exported)
    mocks.findDocument.mockReset()
    mocks.findDocument.mockResolvedValue(null)
    mocks.renderPreview.mockReset()
    mocks.renderPreview.mockImplementation(async () => ({
      element: {},
      width: 480,
      height: 200,
      tint: vi.fn(),
      release: vi.fn(),
    }))

    vi.stubGlobal('Image', class {
      src = ''
      naturalWidth = 600
      naturalHeight = 250
      decode() {
        return new Promise<void>((resolve) => {
          images.push({ resolve })
        })
      }
    })
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    })
    frames = new Map()
    let nextFrame = 1
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(nextFrame, callback)
      return nextFrame++
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    URL.createObjectURL = () => 'blob:fake'
    URL.revokeObjectURL = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 300 })
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 150 })

    container = document.createElement('div')
    document.body.replaceChildren(container)
  })

  afterEach(() => {
    pic.destroy()
    vi.unstubAllGlobals()
  })

  async function open(options: { keepSession?: boolean } = {}) {
    pic = new PaperPic(container, { src: '/receipt.jpg', ...options })
    await finishLoading()
  }

  it('keeps the session after Apply, with the base image and Undo intact', async () => {
    await open({ keepSession: true })
    pic.edit()
    pic.rotate(1)
    expect(pic.getState()).toMatchObject({ canUndo: true, canApply: true })

    const applied = vi.fn()
    pic.on('apply', applied)
    const applying = pic.apply()
    await flush()
    await finishLoading()
    await applying

    expect(applied).toHaveBeenCalledOnce()
    expect(pic.getState()).toMatchObject({ mode: 'view', canUndo: true })
    // The base image is the original photo, not the exported 250 x 600 result.
    expect(pic.getState().image).toMatchObject({ width: 600, height: 250 })

    pic.edit()
    expect(pic.getState()).toMatchObject({ mode: 'edit', canUndo: true })

    pic.undo()
    expect(pic.getState()).toMatchObject({ rotation: 0, canUndo: false })
  })

  it('still ends the session by default', async () => {
    await open()
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    await finishLoading()
    await applying

    expect(pic.getState()).toMatchObject({ mode: 'view', canUndo: false, canApply: false })
  })
})
