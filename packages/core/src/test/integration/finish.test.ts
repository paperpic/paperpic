import type { PaperPic } from '../../index'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, flush, runFrames } from '../browser'
import { mocks, preview, releasePreview, tint } from '../pipeline'
import { announcement, bar, button, control, openViewer, press, toolButton } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('cleaning up the document', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const cleanUp = () => toolButton('Clean up')
  const ruler = () => bar().querySelector<HTMLInputElement>('input[aria-label="Sensitivity"]')!
  const dot = () => cleanUp().querySelector<HTMLElement>('.paperpic-edit-dot')!
  const move = (value: number, type: 'input' | 'change') => {
    ruler().value = String(value)
    ruler().dispatchEvent(new Event(type, { bubbles: true }))
  }

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
    mocks.renderPreview.mockImplementation(async () => preview({ width: 600, height: 250 }))
    pic.edit()
  })

  it('opens a panel in black and white, with a preview, the finishes and a ruler, and no edit yet', () => {
    expect(dot().hidden).toBe(true)

    cleanUp().click()

    expect(pic.getState()).toMatchObject({
      activeTool: 'finish',
      finish: { mode: 'mono', sensitivity: 0.5 },
      canUndo: false,
      canApply: false,
    })
    expect(ruler().closest<HTMLElement>('.paperpic-ruler')!.hidden).toBe(false)
    expect(ruler().value).toBe('50')
    expect(control('finishMono').getAttribute('aria-pressed')).toBe('true')
    expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.hidden).toBe(true)
    expect(button('Apply').parentElement!.hidden).toBe(true)
    expect(mocks.renderPreview.mock.calls[0]!.slice(1, 3)).toEqual([
      [],
      expect.objectContaining({ sensitivity: 0.5, softness: 0.25 }),
    ])
  })

  it('leaves one edit with Done, which its dot marks for everyone', async () => {
    cleanUp().click()
    await flush()
    button('Done').click()

    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'mono', sensitivity: 0.5 },
      canUndo: true,
      canApply: true,
    })
    expect(dot().hidden).toBe(false)
    expect(document.getElementById(cleanUp().getAttribute('aria-describedby')!)!.textContent).toBe('In use')
    expect(mocks.renderPreview).toHaveBeenCalledOnce()

    pic.undo()
    expect(pic.getState().finish.mode).toBe('original')
    expect(dot().hidden).toBe(true)
    expect(cleanUp().hasAttribute('aria-describedby')).toBe(false)
  })

  it('leaves the image as it was with Cancel', async () => {
    cleanUp().click()
    await flush()
    button('Cancel this tool').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'original' },
      canUndo: false,
    })
    expect(releasePreview).toHaveBeenCalledOnce()
  })

  it('shows the ruler live, and keeps its last value as one edit', async () => {
    cleanUp().click()
    await flush()
    onChange.mockClear()
    tint.mockClear()

    move(60, 'input')
    move(70, 'input')
    // The preview repaints once per frame, with the last value
    expect(tint).not.toHaveBeenCalled()
    runFrames()
    expect(tint).toHaveBeenCalledOnce()
    expect(tint).toHaveBeenLastCalledWith({ type: 'threshold', sensitivity: 0.7, softness: 0.25 })
    expect(pic.getState()).toMatchObject({
      finish: { mode: 'mono', sensitivity: 0.7 },
      canUndo: false,
    })
    expect(onChange).toHaveBeenCalledTimes(2)

    move(70, 'change')
    expect(announcement()).toBe('Sensitivity 70%')
    button('Done').click()
    expect(pic.getState()).toMatchObject({
      finish: { mode: 'mono', sensitivity: 0.7 },
      canUndo: true,
    })
    expect(mocks.renderPreview).toHaveBeenCalledOnce()

    pic.undo()
    expect(pic.getState().finish).toEqual({ mode: 'original', sensitivity: 0.5 })
  })

  it('turns gray, and switches between gray and the original by repainting only', async () => {
    cleanUp().click()
    await flush()
    control('finishGray').click()
    expect(pic.getState().finish.mode).toBe('gray')
    expect(control('finishGray').getAttribute('aria-pressed')).toBe('true')
    expect(ruler().disabled).toBe(true)
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
    expect(mocks.renderPreview.mock.calls[1]![2]).toEqual({
      type: 'adjust',
      brightness: 0,
      contrast: 0,
      gray: true,
    })
    await flush()
    tint.mockClear()

    control('finishOriginal').click()
    runFrames()
    expect(tint).toHaveBeenLastCalledWith({ type: 'adjust', brightness: 0, contrast: 0 })
    control('finishGray').click()
    runFrames()
    expect(tint).toHaveBeenLastCalledWith({
      type: 'adjust',
      brightness: 0,
      contrast: 0,
      gray: true,
    })
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)

    button('Done').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'gray' },
      canUndo: true,
      canApply: true,
    })
    expect(dot().hidden).toBe(false)
  })

  it('keeps its finish when it opens again, and the original turns it off and keeps the edits after it', async () => {
    pic.setFinish({ mode: 'gray' })
    pic.rotate(1)
    await flush()
    cleanUp().click()
    expect(pic.getState().finish.mode).toBe('gray')

    control('finishOriginal').click()
    expect(control('finishOriginal').getAttribute('aria-pressed')).toBe('true')
    expect(pic.getState().finish.mode).toBe('original')

    button('Done').click()
    expect(pic.getState()).toMatchObject({
      finish: { mode: 'original' },
      rotation: 90,
      canUndo: true,
      canApply: true,
    })
  })

  it('keeps the arrow keys of the ruler from panning the image, and lets Enter and Esc close the tool', () => {
    cleanUp().click()
    const onKey = vi.fn()
    container.addEventListener('keydown', onKey)
    ruler().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(onKey).not.toHaveBeenCalled()

    press('Enter', {}, ruler())
    expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true })

    cleanUp().click()
    press('Escape', {}, ruler())
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'mono' },
    })
    expect(onKey).toHaveBeenCalledTimes(2)
  })

  it('moves the focus to its ruler, or to its finish in gray, and back to its button', () => {
    cleanUp().focus()
    cleanUp().click()
    expect(document.activeElement).toBe(ruler())
    button('Cancel this tool').click()
    expect(document.activeElement).toBe(cleanUp())

    pic.setFinish({ mode: 'gray' })
    cleanUp().focus()
    cleanUp().click()
    expect(document.activeElement).toBe(control('finishGray'))
  })

  it('keeps the zoom when it changes', async () => {
    pic.zoomTo(2)
    cleanUp().click()
    await flush()
    expect(pic.getState().zoom).toBe(2)
  })

  it('does not compute anything for a rotation', async () => {
    cleanUp().click()
    await flush()
    button('Done').click()
    pic.rotate(1)
    expect(pic.getState().rotation).toBe(90)
    expect(mocks.renderPreview).toHaveBeenCalledOnce()
  })

  it('uses the softness of the option', () => {
    pic.setOptions({ softness: 0 })
    cleanUp().click()
    expect(mocks.renderPreview.mock.calls[0]![2]).toMatchObject({ softness: 0 })
  })

  it('exports with the finish last, which the result has in its pixels when the history ends with Apply', async () => {
    pic.setOptions({ keepHistory: false })
    cleanUp().click()
    await flush()
    button('Done').click()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
      { type: 'rotate', rotation: 90 },
      { type: 'threshold', sensitivity: 0.5, softness: 0.25 },
    ])
    await finishLoading()
    await applying
    expect(pic.getState().finish.mode).toBe('original')
  })

  it('exports gray after brightness and contrast', async () => {
    pic.setAdjustments({ brightness: 0.2 })
    pic.setFinish({ mode: 'gray' })
    void pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
      {
        type: 'adjust',
        brightness: 0.2,
        contrast: 0,
        gray: true,
      },
    ])
  })

  it('shows in Crop, so the image keeps its look, but not in Straighten, which needs the edges of the paper', async () => {
    pic.setFinish({ mode: 'mono' })
    await flush()

    pic.openTool('crop')
    expect(pic.getState().activeTool).toBe('crop')
    expect(mocks.renderPreview).toHaveBeenCalledOnce()
    expect(releasePreview).not.toHaveBeenCalled()
    pic.cancelTool()

    pic.openTool('perspective')
    expect(pic.getState().activeTool).toBe('perspective')
    expect(releasePreview).toHaveBeenCalledOnce()

    pic.cancelTool()
    expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
    expect(mocks.renderPreview.mock.calls[1]![2]).toMatchObject({ sensitivity: 0.5 })
  })

  it('shows gray in Straighten, which keeps the edges of the paper', async () => {
    pic.setFinish({ mode: 'gray' })
    await flush()
    pic.openTool('perspective')
    expect(pic.getState().activeTool).toBe('perspective')
    expect(mocks.renderPreview).toHaveBeenCalledOnce()
    expect(releasePreview).not.toHaveBeenCalled()
  })

  it('changes what its open panel shows from setFinish, which confirmTool keeps', () => {
    pic.openTool('finish')
    pic.setFinish({ sensitivity: 0.8 })
    expect(pic.getState()).toMatchObject({
      activeTool: 'finish',
      finish: { mode: 'mono', sensitivity: 0.8 },
      canUndo: false,
    })
    expect(ruler().value).toBe('80')

    pic.setFinish({ mode: 'gray' })
    expect(control('finishGray').getAttribute('aria-pressed')).toBe('true')

    pic.confirmTool()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'gray', sensitivity: 0.8 },
      canUndo: true,
    })
  })

  it('does nothing outside the edit mode or while another tool is open', () => {
    pic.openTool('crop')
    pic.setFinish({ mode: 'mono' })
    pic.openTool('finish')
    expect(pic.getState()).toMatchObject({
      activeTool: 'crop',
      finish: { mode: 'original' },
    })
    pic.cancel()
    pic.setFinish({ mode: 'mono' })
    pic.openTool('finish')
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      finish: { mode: 'original' },
    })
  })

  it('works from code when it is not one of the chosen tools', () => {
    pic.setOptions({
      tools: ['crop'],
    })
    pic.setFinish({ mode: 'mono' })
    expect(pic.getState().finish.mode).toBe('mono')
    pic.openTool('finish')
    expect(pic.getState().activeTool).toBe('finish')
  })

  it('explains a finish or a sensitivity out of range', () => {
    expect(() => pic.setFinish({ sensitivity: 2 })).toThrow('between 0 and 1')
    expect(() => pic.setFinish({ mode: 'sepia' as never })).toThrow(`mode must be one of 'original', 'gray', 'mono', got sepia`)
    expect(pic.getState().finish.mode).toBe('original')
  })
})
