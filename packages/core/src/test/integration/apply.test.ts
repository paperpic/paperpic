import type { PaperPic } from '../../index'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ALL_TOOL_IDS } from '../../tools'
import { finishLoading, flush, images } from '../browser'
import { exported, mocks } from '../pipeline'
import { announcement, applyEdits, bar, button, control, message, openViewer, viewport } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('applying', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
  })

  it('applies: emits the image, shows it as the new base and goes back to viewing', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)

    onChange.mockClear()
    const applying = pic.apply()
    expect(pic.getState().busy).toBe(true)
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ busy: true }))
    expect(message()).toBe('Applying changes')

    await flush()
    expect(mocks.exportImage).toHaveBeenCalledOnce()
    expect(mocks.exportImage.mock.calls[0]![0]).toMatchObject({
      width: 600,
      height: 250,
      source: '/receipt.jpg',
      steps: [
        { type: 'rotate', rotation: 90 },
      ],
    })
    await finishLoading()
    await applying

    expect(onApply).toHaveBeenCalledWith(exported)
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      rotation: 0,
      busy: false,
      canUndo: false,
    })
    expect(bar().hidden).toBe(true)
    expect(announcement()).toBe('Changes applied')
  })

  it('keeps the announcement of Apply when a wrapper passes the same options again', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)

    // A render passes new arrays and objects with the same contents, and undefined for the options not set
    pic.setOptions({
      src: '/receipt.jpg',
      tools: [...ALL_TOOL_IDS],
      output: undefined,
      labels: undefined,
    })
    expect(announcement()).toBe('Changes applied')

    // Equal contents count, not the same object, so a changed label still reaches the buttons
    pic.setOptions({
      labels: { edit: 'Modify' },
    })
    expect(control('edit').getAttribute('aria-label')).toBe('Modify')
  })

  it('passes the output options on', async () => {
    pic.setOptions({
      output: { type: 'image/webp', quality: 0.5 },
      maxOutputSize: 1000,
    })
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0]).toMatchObject({
      output: { type: 'image/webp', quality: 0.5 },
      maxOutputSize: 1000,
    })
    await finishLoading()
    await applying
  })

  it('does not apply without changes', async () => {
    pic.edit()
    await pic.apply()
    expect(mocks.exportImage).not.toHaveBeenCalled()
  })

  it('ignores edits while applying', async () => {
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()

    pic.rotate(1)
    pic.undo()
    pic.cancel()
    expect(pic.getState()).toMatchObject({ mode: 'edit', rotation: 90 })
    expect(button('Undo').getAttribute('aria-disabled')).toBe('true')

    await flush()
    await finishLoading()
    await applying
  })

  it('keeps the edit open and reports the error when applying fails', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)

    await pic.apply()

    expect(onError.mock.calls[0]![0]).toMatchObject({
      phase: 'apply',
      error: { message: 'too large' },
    })
    expect(pic.getState()).toMatchObject({ mode: 'edit', busy: false, canApply: true })
    expect(message()).toBe('The changes could not be applied')

    pic.undo()
    expect(message()).toBeNull()
  })

  it('reports a failure as an Error, also when something threw another value', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue('out of memory')
    pic.edit()
    pic.rotate(1)

    await pic.apply()

    const { error } = onError.mock.calls[0]![0]
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ message: 'out of memory', cause: 'out of memory' })
  })

  it('keeps a failure on screen while it announces other changes, such as the zoom', async () => {
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)
    await pic.apply()

    pic.zoomIn()

    expect(message()).toBe('The changes could not be applied')
    expect(announcement()).toMatch(/^Zoom \d+%$/)
  })

  it('marks only the image busy, so screen readers do not hold back the message about the work', async () => {
    pic.edit()
    pic.rotate(1)

    const applying = pic.apply()
    expect(viewport().getAttribute('aria-busy')).toBe('true')
    expect(container.querySelector('.paperpic')!.hasAttribute('aria-busy')).toBe(false)
    expect(container.querySelector('[aria-busy="true"] [role="status"]')).toBeNull()

    await flush()
    await finishLoading()
    await applying
    expect(viewport().getAttribute('aria-busy')).toBe('false')
  })

  it('applies when an apply listener throws, because the Apply did not fail', async () => {
    const reportError = vi.fn()
    vi.stubGlobal('reportError', reportError)
    const failure = new Error('the upload failed')
    const onError = vi.fn()
    pic.on('error', onError)
    pic.on('apply', () => {
      throw failure
    })
    pic.edit()
    pic.rotate(1)
    onChange.mockClear()

    await applyEdits(pic)

    expect(reportError).toHaveBeenCalledWith(failure)
    expect(onError).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'view', busy: false }))
    expect(message()).toBeNull()
  })

  it('keeps the result when a wrapper sends the same source again', async () => {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)
    const count = images.length

    pic.setOptions({ src: '/receipt.jpg', alt: 'Same source' })
    expect(images).toHaveLength(count)
  })

  it('brings back the original with reload', async () => {
    const onLoad = vi.fn()
    pic.on('load', onLoad)
    pic.reload()
    await finishLoading()
    expect(onLoad).toHaveBeenCalledOnce()
  })

  it('ignores a result that arrives after a new source', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ src: '/another.jpg' })
    await flush()
    images[1]?.resolve()
    await finishLoading()
    await applying
    expect(onApply).not.toHaveBeenCalled()
  })

  it('ignores a result that arrives after editing was turned off, which discarded the edit', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ editable: false })
    expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
    const count = images.length
    await flush()
    await finishLoading()
    await applying

    expect(images).toHaveLength(count + 1)
    expect(onApply).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 600, height: 250 },
    })
  })

  it('ignores a failure that arrives after editing was turned off', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ editable: false })
    await applying

    expect(onError).not.toHaveBeenCalled()
    expect(message()).toBeNull()
  })

  it('ignores a result that arrives after destroy', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.destroy()
    await flush()
    await finishLoading()
    await applying
    expect(onApply).not.toHaveBeenCalled()
  })
})
