import type { PaperPic } from './index'
import type { OpenViewer } from './test/viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, flush, stubImages } from './test/browser'
import { exported, mocks, releasePreview } from './test/pipeline'
import { applyEdits, button, buttonWithText, message, openViewer, viewport } from './test/viewer'

vi.mock('./pipeline/detection', { spy: true })
vi.mock('./pipeline/export', { spy: true })
vi.mock('./pipeline/preview', { spy: true })

describe('keeping the history after Apply', () => {
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  beforeEach(async () => {
    ({ onChange, pic } = await openViewer())
    // The result has the size of the export, so the state tells it from the source
    stubImages(exported)
  })

  it('shows the result, and goes on with the same edits on the next Edit', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 250, height: 600 },
      rotation: 0,
      canUndo: false,
      canRedo: false,
      canApply: false,
    })

    pic.edit()
    expect(pic.getState()).toMatchObject({
      image: { width: 600, height: 250 },
      rotation: 90,
      canUndo: true,
      canApply: false,
    })
    expect(button('Apply').getAttribute('aria-disabled')).toBe('true')
  })

  it('does not apply again without new changes', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)
    pic.edit()
    await pic.apply()
    expect(mocks.exportImage).toHaveBeenCalledOnce()
  })

  it('undoes past the Apply, and applies the source once every edit is undone', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.edit()
    pic.undo()
    expect(pic.getState()).toMatchObject({
      rotation: 0,
      canUndo: false,
      canRedo: true,
      canApply: true,
    })

    await applyEdits(pic)
    expect(mocks.exportImage).toHaveBeenCalledTimes(2)
    expect(mocks.exportImage.mock.calls[1]![0]).toMatchObject({ width: 600, height: 250, steps: [] })
  })

  it('goes back to the last Apply with Cancel, not to the source, and asks only with new changes', async () => {
    const downloads: unknown[] = []
    pic.on('download', ({ source, preventDefault }) => {
      downloads.push(source)
      preventDefault()
    })
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.edit()
    button('Cancel').click()
    expect(pic.getState().mode).toBe('view')

    pic.edit()
    pic.rotate(1)
    button('Cancel').click()
    expect(pic.getState().mode).toBe('edit')
    buttonWithText('Discard').click()
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 250, height: 600 },
      rotation: 0,
    })
    pic.download()
    expect(downloads).toEqual([exported.blob])

    pic.edit()
    expect(pic.getState()).toMatchObject({ rotation: 90, canUndo: true, canApply: false })
  })

  it('keeps the preview for the next Edit, and computes it while viewing without a change', async () => {
    pic.edit()
    pic.setFinish({ mode: 'mono' })
    await flush()
    await applyEdits(pic)
    expect(releasePreview).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({
      image: { width: 250, height: 600 },
      finish: { mode: 'mono' },
    })

    pic.edit()
    expect(pic.getState().image).toEqual({ width: 480, height: 200 })
    pic.setFinish({ mode: 'gray' })
    await flush()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)

    pic.cancel()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(3)
    expect(viewport().getAttribute('aria-busy')).toBe('false')
    onChange.mockClear()
    await flush()
    expect(onChange).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 250, height: 600 },
    })
  })

  it('asks for the preview again on Edit when it failed while viewing', async () => {
    pic.edit()
    pic.setFinish({ mode: 'mono' })
    await flush()
    await applyEdits(pic)
    pic.edit()
    pic.setFinish({ mode: 'gray' })
    await flush()

    const onError = vi.fn()
    pic.on('error', onError)
    mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
    pic.cancel()
    await flush()
    expect(onError).not.toHaveBeenCalled()
    expect(message()).toBeNull()

    pic.edit()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(4)
  })

  it.each([
    [
      'reload()',
      () => pic.reload(),
    ],
    [
      'a new src',
      () => pic.setOptions({ src: '/invoice.jpg' }),
    ],
  ])('ends the history with %s', async (_, end) => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    end()
    await finishLoading()
    pic.edit()
    expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
  })

  it.each([
    [
      'turning keepHistory off',
      { keepHistory: false },
    ],
    [
      'a read-only viewer',
      { editable: false },
    ],
  ])('ends the history with %s, and keeps the result as the image', async (_, options) => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.setOptions(options)
    pic.setOptions({ editable: true })
    expect(pic.getState().image).toEqual({ width: 250, height: 600 })
    pic.edit()
    expect(pic.getState()).toMatchObject({
      image: { width: 250, height: 600 },
      canUndo: false,
      rotation: 0,
    })
  })

  it('discards an open edit when keepHistory turns off after an Apply', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.edit()
    pic.rotate(1)
    pic.setOptions({ keepHistory: false })
    expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
    pic.edit()
    expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
  })

  it('lets a running Apply finish when keepHistory turns off, and ends the history then', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ keepHistory: false })
    expect(pic.getState()).toMatchObject({ mode: 'edit', busy: true })
    await flush()
    await finishLoading()
    await applying
    expect(onApply).toHaveBeenCalledTimes(2)
    pic.edit()
    expect(pic.getState()).toMatchObject({
      image: { width: 250, height: 600 },
      canUndo: false,
      rotation: 0,
    })
  })

  it('keeps the edit open when a running Apply fails after keepHistory turns off, and ends the history with it', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    pic.edit()
    pic.rotate(1)
    mocks.exportImage.mockRejectedValueOnce(new Error('No memory'))
    const applying = pic.apply()
    pic.setOptions({ keepHistory: false })
    await flush()
    await applying
    expect(onError).toHaveBeenCalledOnce()
    expect(pic.getState()).toMatchObject({
      mode: 'edit',
      busy: false,
      canApply: true,
    })
    expect(message()).toBe('The changes could not be applied')

    // Another option leaves the edit alone, and Cancel ends the history with it
    pic.setOptions({ alt: 'A receipt' })
    expect(pic.getState().mode).toBe('edit')
    pic.cancel()
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 250, height: 600 },
    })
    pic.edit()
    expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
  })

  it('opens a tool on the frame only once the pixels on display are those of the edits', async () => {
    pic.edit()
    pic.setFinish({ mode: 'mono' })
    await flush()
    pic.on('error', vi.fn())
    mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
    pic.setFinish({ mode: 'gray' })
    await flush()

    // The preview of the earlier edits stays on display, and a tool would place its area on those pixels
    pic.openTool('redact')
    expect(pic.getState().activeTool).toBeNull()

    pic.undo()
    await flush()
    pic.openTool('redact')
    expect(pic.getState().activeTool).toBe('redact')
  })

  it('renders a preview again after it failed while editing', async () => {
    pic.edit()
    pic.setFinish({ mode: 'mono' })
    await flush()
    await applyEdits(pic)
    pic.edit()
    pic.setFinish({ mode: 'gray' })
    await flush()

    pic.on('error', vi.fn())
    mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
    pic.undo()
    await flush()
    const renders = mocks.renderPreview.mock.calls.length
    pic.cancel()
    pic.edit()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(renders + 1)
  })
})
