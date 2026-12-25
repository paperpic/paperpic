import type { PaperPic } from '../../index'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flush } from '../browser'
import { mocks, releasePreview } from '../pipeline'
import { button, message, openViewer, toolButton } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('previewing the edits', () => {
  let pic: PaperPic

  const crop = () => toolButton('Crop')

  beforeEach(async () => {
    ({ pic } = await openViewer())
    pic.edit()
  })

  it('fits the preview in the viewer, like any other image', async () => {
    expect(pic.getState().zoom).toBe(0.5)
    crop().click()
    button('Done').click()
    await flush()
    expect(pic.getState()).toMatchObject({ zoom: 0.625, fit: 'image' })

    pic.undo()
    expect(pic.getState()).toMatchObject({ zoom: 0.5, fit: 'image' })
  })

  it('goes back to the image with Undo, without computing anything', async () => {
    crop().click()
    button('Done').click()
    await flush()

    pic.undo()

    expect(mocks.renderPreview).toHaveBeenCalledOnce()
    expect(pic.getState().image).toEqual({ width: 600, height: 250 })
    expect(releasePreview).toHaveBeenCalledOnce()

    pic.redo()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
  })

  it('does not compute the preview again for a rotation after the crop', async () => {
    crop().click()
    button('Done').click()
    await flush()

    pic.rotate(1)
    expect(pic.getState()).toMatchObject({
      rotation: 90,
      image: { width: 480, height: 200 },
    })
    expect(mocks.renderPreview).toHaveBeenCalledOnce()

    pic.undo()
    expect(pic.getState()).toMatchObject({
      rotation: 0,
      image: { width: 480, height: 200 },
    })
    expect(mocks.renderPreview).toHaveBeenCalledOnce()
  })

  it('bakes an earlier rotation into the preview', async () => {
    pic.rotate(1)
    crop().click()
    button('Done').click()
    expect(mocks.renderPreview.mock.calls[0]![1][0]).toEqual({ type: 'rotate', rotation: 90 })
    await flush()
    expect(pic.getState().rotation).toBe(0)
  })

  it('ignores a preview that newer edits have replaced', async () => {
    crop().click()
    button('Done').click()
    pic.undo()
    await flush()
    expect(pic.getState().image).toEqual({ width: 600, height: 250 })
    expect(releasePreview).toHaveBeenCalledOnce()
  })

  it('renders only the latest edits after the preview on its way, and skips the ones between', async () => {
    mocks.renderPreview.mockClear()
    pic.flip()
    pic.setFinish({ mode: 'mono' })
    pic.undo()
    expect(mocks.renderPreview).toHaveBeenCalledOnce()

    await flush()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
    expect(mocks.renderPreview.mock.calls[1]!.slice(1, 3)).toEqual([
      [
        { type: 'flip' },
      ],
      null,
    ])
    // The first one arrived after newer edits
    expect(releasePreview).toHaveBeenCalledOnce()
    expect(pic.getState().image).toEqual({ width: 480, height: 200 })
  })

  it('ignores a preview that arrives after destroy', async () => {
    crop().click()
    button('Done').click()
    pic.destroy()
    await flush()
    expect(releasePreview).toHaveBeenCalledOnce()
  })

  it('reports a preview that fails, and the edit stays open', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.renderPreview.mockRejectedValue(new Error('too large'))
    crop().click()
    button('Done').click()
    await flush()
    expect(onError.mock.calls[0]![0]).toMatchObject({
      phase: 'preview',
      error: { message: 'too large' },
    })
    expect(pic.getState()).toMatchObject({ mode: 'edit', canUndo: true })
    // The image on display is not cropped, so another crop would land on the wrong pixels. Undo brings it back
    expect(crop().getAttribute('aria-disabled')).toBe('true')
    // Its own message, because nothing was applied
    expect(message()).toBe('The changes could not be shown')
    pic.undo()
    expect(crop().getAttribute('aria-disabled')).toBe('false')
  })
})
