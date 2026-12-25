import type { PaperPic } from '../../index'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, flush, runFrames } from '../browser'
import { mocks, preview, releasePreview, tint } from '../pipeline'
import { announcement, bar, button, openViewer, toolButton } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('adjusting brightness and contrast', () => {
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const adjust = () => toolButton('Adjust')
  const option = (name: string) => [
    ...bar().querySelectorAll<HTMLButtonElement>('.paperpic-edit-option'),
  ].find(element => element.textContent === name)!
  const ruler = (name: string) => bar().querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!
  const shown = (name: string) => !ruler(name).closest<HTMLElement>('.paperpic-ruler')!.hidden
  const dot = (element: HTMLElement) => element.querySelector<HTMLElement>('.paperpic-edit-dot')!
  const move = (name: string, value: number, type: 'input' | 'change') => {
    ruler(name).value = String(value)
    ruler(name).dispatchEvent(new Event(type, { bubbles: true }))
  }

  beforeEach(async () => {
    ({ onChange, pic } = await openViewer())
    mocks.renderPreview.mockImplementation(async () => preview({ width: 600, height: 250 }))
    pic.edit()
  })

  it('opens a panel with the ruler of brightness, and a preview it can repaint', () => {
    adjust().click()

    expect(pic.getState()).toMatchObject({
      activeTool: 'adjust',
      adjustments: { brightness: 0, contrast: 0 },
      canUndo: false,
    })
    expect(shown('Brightness')).toBe(true)
    expect(shown('Contrast')).toBe(false)
    expect(option('Brightness').getAttribute('aria-pressed')).toBe('true')
    expect(ruler('Brightness').value).toBe('0')
    expect(mocks.renderPreview.mock.calls[0]!.slice(1, 3)).toEqual([
      [],
      { type: 'adjust', brightness: 0, contrast: 0 },
    ])
  })

  it('chooses which tone its ruler changes', () => {
    adjust().click()
    option('Contrast').click()
    expect(shown('Contrast')).toBe(true)
    expect(shown('Brightness')).toBe(false)
    expect(option('Contrast').getAttribute('aria-pressed')).toBe('true')
    expect(option('Brightness').getAttribute('aria-pressed')).toBe('false')
  })

  it('shows the ruler live, and leaves one edit with both tones on Done', async () => {
    adjust().click()
    await flush()
    onChange.mockClear()
    tint.mockClear()

    move('Brightness', 20, 'input')
    move('Brightness', 30, 'input')
    runFrames()
    expect(tint).toHaveBeenCalledOnce()
    expect(tint).toHaveBeenLastCalledWith({ type: 'adjust', brightness: 0.3, contrast: 0 })
    expect(pic.getState()).toMatchObject({
      adjustments: { brightness: 0.3, contrast: 0 },
      canUndo: false,
    })
    expect(onChange).toHaveBeenCalledTimes(2)
    move('Brightness', 30, 'change')
    expect(announcement()).toBe('Brightness +30')

    option('Contrast').click()
    move('Contrast', -20, 'change')
    expect(announcement()).toBe('Contrast -20')

    button('Done').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      adjustments: { brightness: 0.3, contrast: -0.2 },
      canUndo: true,
      canApply: true,
    })
    expect(dot(adjust()).hidden).toBe(false)
    expect(mocks.renderPreview).toHaveBeenCalledOnce()

    pic.undo()
    expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0 })
    expect(dot(adjust()).hidden).toBe(true)
  })

  it('catches the ruler at 0', () => {
    adjust().click()
    move('Brightness', 2, 'input')
    expect(ruler('Brightness').value).toBe('0')
    expect(pic.getState().adjustments.brightness).toBe(0)
  })

  it('leaves the image as it was with Cancel', async () => {
    adjust().click()
    await flush()
    move('Brightness', 40, 'input')
    button('Cancel this tool').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      adjustments: { brightness: 0, contrast: 0 },
      canUndo: false,
    })
    expect(releasePreview).toHaveBeenCalledOnce()
  })

  it('is no change when the values go back to 0', () => {
    pic.setAdjustments({ brightness: 0.4 })
    pic.setAdjustments({ brightness: 0 })
    expect(pic.getState()).toMatchObject({ canUndo: true, canApply: false })
  })

  it('cannot open in black and white, which leaves its tones out', async () => {
    pic.setAdjustments({ contrast: 0.5 })
    expect(dot(adjust()).hidden).toBe(false)
    pic.setFinish({ mode: 'mono' })

    expect(adjust().getAttribute('aria-disabled')).toBe('true')
    expect(dot(adjust()).hidden).toBe(true)
    adjust().click()
    pic.openTool('adjust')
    expect(pic.getState().activeTool).toBeNull()
    pic.setAdjustments({ brightness: 0.5 })
    expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0.5 })
    await flush()
    expect(mocks.renderPreview.mock.calls.at(-1)![2]).toMatchObject({ type: 'threshold' })

    pic.setFinish({ mode: 'original' })
    expect(adjust().getAttribute('aria-disabled')).toBe('false')
    await flush()
    expect(mocks.renderPreview.mock.calls.at(-1)![2]).toEqual({ type: 'adjust', brightness: 0, contrast: 0.5 })
  })

  it('shows its tones while Crop is open, without computing the preview again', async () => {
    pic.setAdjustments({ brightness: 0.2 })
    await flush()
    pic.openTool('crop')
    pic.cancelTool()
    expect(mocks.renderPreview).toHaveBeenCalledOnce()
  })

  it('closes when the edit ends', () => {
    adjust().click()
    pic.cancel()
    expect(pic.getState().activeTool).toBeNull()
    pic.edit()
    expect(bar().querySelector<HTMLElement>('.paperpic-edit-tool')!.hidden).toBe(true)
  })

  it('exports with the adjustments last, which the result has in its pixels when the history ends with Apply', async () => {
    pic.setOptions({ keepHistory: false })
    pic.setAdjustments({ brightness: 0.1, contrast: 0.2 })
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
      { type: 'rotate', rotation: 90 },
      { type: 'adjust', brightness: 0.1, contrast: 0.2 },
    ])
    await finishLoading()
    await applying
    expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0 })
  })

  it('does nothing outside the edit mode or while another tool is open, and works without its button', () => {
    pic.openTool('crop')
    pic.setAdjustments({ brightness: 0.5 })
    pic.openTool('adjust')
    expect(pic.getState()).toMatchObject({
      activeTool: 'crop',
      adjustments: { brightness: 0 },
    })
    pic.cancelTool()

    pic.setOptions({
      tools: ['crop'],
    })
    pic.setAdjustments({ brightness: 0.5 })
    expect(pic.getState().adjustments.brightness).toBe(0.5)
    pic.openTool('adjust')
    expect(pic.getState().activeTool).toBe('adjust')
    pic.cancelTool()
    pic.setOptions({ tools: undefined })

    pic.cancel()
    pic.setAdjustments({ brightness: 0.5 })
    expect(pic.getState().adjustments.brightness).toBe(0)
  })

  it('explains a value out of range', () => {
    expect(() => pic.setAdjustments({ contrast: -2 })).toThrow('contrast must be between -1 and 1, got -2')
  })
})
