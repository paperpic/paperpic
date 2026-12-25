import type { Operation } from './operations'
import type { Preview } from './preview'
import type { PreviewEdits } from './preview-controller'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderPreview } from './preview'
import { PreviewController } from './preview-controller'

vi.mock('./preview', () => ({
  renderPreview: vi.fn(),
}))

const render = vi.mocked(renderPreview)
const IMAGE = {
  element: document.createElement('canvas'),
  width: 100,
  height: 50,
  release: vi.fn(),
}
const FLIP: Operation = { type: 'flip' }
const BRIGHT: Operation = { type: 'adjust', brightness: 0.4, contrast: 0 }
const DIM: Operation = { type: 'adjust', brightness: -0.4, contrast: 0 }

function createPreview(size = { width: 100, height: 50 }) {
  return ({
    element: document.createElement('canvas'),
    ...size,
    tint: vi.fn(),
    release: vi.fn(),
  }) satisfies Preview
}

const settle = () => new Promise(resolve => setTimeout(resolve))

describe('preview controller', () => {
  let edits: PreviewEdits
  let frames: FrameRequestCallback[]

  beforeEach(() => {
    edits = { done: [], draft: null, withoutThreshold: false }
    frames = []
    render.mockReset()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
    vi.stubGlobal('cancelAnimationFrame', () => frames.splice(0))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function create() {
    const host = {
      image: () => IMAGE,
      edits: () => edits,
      runner: {
        prepare: vi.fn(),
        run: vi.fn(),
      },
      changed: vi.fn(),
      ready: vi.fn(),
      failed: vi.fn(),
      repaint: vi.fn(),
    }
    return {
      host,
      controller: new PreviewController(host),
    }
  }

  it('needs no preview while the image itself shows the edits', () => {
    const { controller, host } = create()
    expect(controller.update()).toBe(false)
    expect(render).not.toHaveBeenCalled()
    expect(controller.current).toBeNull()
    expect(controller.isCurrent()).toBe(true)
    expect(host.changed).toHaveBeenCalledWith(true)
  })

  it('shows a preview once it arrives, and says whether the size changed', async () => {
    const preview = createPreview({ width: 60, height: 50 })
    render.mockResolvedValue(preview)
    const { controller, host } = create()
    edits.done = [FLIP]
    expect(controller.update()).toBe(false)
    expect(controller.pending).toBe(true)
    expect(controller.isCurrent()).toBe(false)
    await settle()
    expect(controller.current).toBe(preview)
    expect(controller.isCurrent()).toBe(true)
    expect(host.changed.mock.calls).toEqual([
      [false],
    ])
    expect(host.ready).toHaveBeenCalledOnce()
  })

  it('only repaints for other tones of the same kind', async () => {
    const preview = createPreview()
    render.mockResolvedValue(preview)
    const { controller, host } = create()
    edits.done = [BRIGHT]
    controller.update()
    await settle()
    edits.done = [DIM]
    expect(controller.update()).toBe(true)
    frames.forEach(frame => frame(0))
    expect(render).toHaveBeenCalledOnce()
    expect(preview.tint).toHaveBeenLastCalledWith(expect.objectContaining({ brightness: -0.4 }))
    expect(host.repaint).toHaveBeenCalledOnce()
  })

  it('paints the latest tones on a preview that arrives after they moved', async () => {
    const preview = createPreview()
    render.mockResolvedValue(preview)
    const { controller } = create()
    edits.done = [BRIGHT]
    controller.update()
    edits.done = [DIM]
    await settle()
    expect(preview.tint).toHaveBeenCalledWith(expect.objectContaining({ brightness: -0.4 }))
  })

  it('asks for tones when an open tool shows some that change nothing', () => {
    render.mockResolvedValue(createPreview())
    const { controller } = create()
    edits.draft = { type: 'adjust', brightness: 0, contrast: 0 }
    controller.update()
    expect(render.mock.lastCall?.[2]).toEqual({ type: 'adjust', brightness: 0, contrast: 0 })
  })

  it('leaves black and white out when asked to', () => {
    const { controller } = create()
    edits.done = [
      {
        type: 'finish',
        mode: 'mono',
        sensitivity: 0.5,
        softness: 0.5,
      },
    ]
    edits.withoutThreshold = true
    controller.update()
    expect(render).not.toHaveBeenCalled()
  })

  it('goes back to the image, and releases the preview', async () => {
    const preview = createPreview()
    render.mockResolvedValue(preview)
    const { controller } = create()
    edits.done = [FLIP]
    controller.update()
    await settle()
    controller.clear()
    expect(controller.current).toBeNull()
    expect(preview.release).toHaveBeenCalledOnce()
  })

  it('reports a failure, and renders the same edits again when asked', async () => {
    const cause = new Error('worker')
    render.mockRejectedValueOnce(cause).mockResolvedValueOnce(createPreview())
    const { controller, host } = create()
    edits.done = [FLIP]
    controller.update()
    await settle()
    expect(host.failed).toHaveBeenCalledWith(cause)
    expect(controller.isCurrent()).toBe(false)
    controller.update()
    await settle()
    expect(controller.isCurrent()).toBe(true)
  })

  it('releases a preview that arrives after it is destroyed, without a word', async () => {
    const preview = createPreview()
    render.mockResolvedValue(preview)
    const { controller, host } = create()
    edits.done = [FLIP]
    controller.update()
    controller.destroy()
    await settle()
    expect(preview.release).toHaveBeenCalledOnce()
    expect(host.changed).not.toHaveBeenCalled()
  })
})
