import type { PaperPic } from './index'
import type { CanvasMocks } from './test/canvas'
import type { OpenViewer } from './test/viewer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, flush, runFrames } from './test/browser'
import { stubCanvas } from './test/canvas'
import { mocks, preview } from './test/pipeline'
import { applyEdits, bar, button, control, openViewer, press, toolButton, viewport } from './test/viewer'

vi.mock('./pipeline/detection', { spy: true })
vi.mock('./pipeline/export', { spy: true })
vi.mock('./pipeline/preview', { spy: true })

describe('watermarking', () => {
  let container: HTMLElement
  let fillText: CanvasMocks['fillText']
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const watermark = () => toolButton('Watermark')
  const field = () => control<HTMLInputElement>('watermarkText')
  const dot = () => watermark().querySelector<HTMLElement>('.paperpic-edit-dot')!
  const type = (text: string) => {
    field().value = text
    field().dispatchEvent(new Event('input', { bubbles: true }))
  }
  /** The texts that the last paint repeated over the image. */
  const painted = () => {
    fillText.mockClear()
    runFrames()
    return new Set(fillText.mock.calls.map(([text]) => text))
  }

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
    fillText = stubCanvas().fillText
    mocks.renderPreview.mockImplementation(async () => preview({ width: 600, height: 250 }))
    pic.edit()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('opens a panel with an empty field, and no edit yet', () => {
    watermark().click()
    expect(pic.getState()).toMatchObject({
      activeTool: 'watermark',
      watermark: { text: '' },
      canConfirm: true,
      canUndo: false,
    })
    expect(field().hidden).toBe(false)
    expect(field().value).toBe('')
    expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.textContent).toBe('Watermark')
    expect(mocks.renderPreview).not.toHaveBeenCalled()
  })

  it('proposes the text of the option, selected, but adds nothing by itself', () => {
    pic.setOptions({ watermark: 'Only for the lease' })
    expect(pic.getState().watermark.text).toBe('')
    expect(painted().size).toBe(0)

    viewport().focus()
    watermark().click()
    expect(field().value).toBe('Only for the lease')
    expect(document.activeElement).toBe(field())
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 18])
    expect(pic.getState().watermark.text).toBe('Only for the lease')
  })

  it('repeats the text over the image as the user types, and leaves one edit on Done', () => {
    watermark().click()
    onChange.mockClear()
    type('Only for ')
    type('Only for the bank ')
    expect(pic.getState()).toMatchObject({
      watermark: { text: 'Only for the bank ' },
      canUndo: false,
    })
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(painted()).toEqual(new Set(['Only for the bank']))

    button('Done').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      watermark: { text: 'Only for the bank' },
      canUndo: true,
      canApply: true,
    })
    expect(dot().hidden).toBe(false)
    expect(painted()).toEqual(new Set(['Only for the bank']))
    // The text needs no other pixels
    expect(mocks.renderPreview).not.toHaveBeenCalled()

    pic.undo()
    expect(pic.getState()).toMatchObject({
      watermark: { text: '' },
      canApply: false,
    })
    expect(dot().hidden).toBe(true)
    expect(painted().size).toBe(0)
  })

  it('leaves the image as it was with Cancel', () => {
    watermark().click()
    type('Copy')
    button('Cancel this tool').click()
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      watermark: { text: '' },
      canUndo: false,
    })
    expect(painted().size).toBe(0)
  })

  it('leaves no edit when the text does not change, and removes the watermark with an empty field', () => {
    pic.setWatermark({ text: 'Copy' })
    pic.openTool('watermark')
    type('Copy  ')
    pic.confirmTool()
    pic.undo()
    expect(pic.getState()).toMatchObject({
      watermark: { text: '' },
      canUndo: false,
    })
    pic.redo()

    pic.openTool('watermark')
    type('   ')
    pic.confirmTool()
    expect(pic.getState()).toMatchObject({
      watermark: { text: '' },
      canApply: false,
    })
  })

  it('types the keys of the viewer into the field, and closes with Enter or Esc', () => {
    watermark().click()
    const zoom = pic.getState().zoom
    press('+', {}, field())
    press('z', { ctrlKey: true }, field())
    expect(pic.getState().zoom).toBe(zoom)

    type('Copy')
    press('Enter', {}, field())
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      watermark: { text: 'Copy' },
    })

    watermark().click()
    type('Draft')
    press('Escape', {}, field())
    expect(pic.getState()).toMatchObject({
      activeTool: null,
      watermark: { text: 'Copy' },
    })
  })

  it('sets the text from code, or changes the field while the tool is open', () => {
    pic.setWatermark({ text: '  Only for the lease ' })
    expect(pic.getState()).toMatchObject({
      watermark: { text: 'Only for the lease' },
      canUndo: true,
    })

    pic.openTool('watermark')
    pic.setWatermark({ text: 'Only for the bank' })
    expect(field().value).toBe('Only for the bank')
    expect(pic.getState()).toMatchObject({
      watermark: { text: 'Only for the bank' },
      activeTool: 'watermark',
    })
    pic.confirmTool()

    pic.setWatermark({ text: '' })
    expect(pic.getState().watermark.text).toBe('')
    expect(() => pic.setWatermark({
      text: 'a'.repeat(101),
    })).toThrow(RangeError)
  })

  it('does nothing from code outside the edit mode, or while another tool is open', () => {
    pic.openTool('adjust')
    pic.setWatermark({ text: 'Copy' })
    pic.cancelTool()
    pic.cancel()
    pic.setWatermark({ text: 'Copy' })
    expect(pic.getState().watermark.text).toBe('')
  })

  it('keeps the text before the focus leaves the field, so a page that applies on focus gets it', async () => {
    pic.rotate()
    watermark().click()
    field().focus()
    type('Copy')
    container.addEventListener('focusin', () => pic.apply(), { once: true })
    press('Enter', {}, field())
    await flush()
    await finishLoading()
    expect(mocks.exportImage).toHaveBeenCalledWith(expect.objectContaining({ watermark: 'Copy' }))
  })

  it('does nothing from code while Apply runs', async () => {
    pic.rotate()
    const applying = pic.apply()
    pic.setWatermark({ text: 'Copy' })
    await flush()
    await finishLoading()
    await applying
    pic.edit()
    expect(pic.getState().watermark.text).toBe('')
  })

  it('puts a text from code on one line, as its field shows it', () => {
    pic.setWatermark({ text: 'Only for\nthe lease' })
    expect(pic.getState().watermark.text).toBe('Only for the lease')

    pic.openTool('watermark')
    pic.setWatermark({ text: 'Only for\r\nthe bank' })
    expect(field().value).toBe('Only for the bank')
    expect(pic.getState().watermark.text).toBe('Only for the bank')
  })

  it('shows the image without the text in Crop and Straighten, which change its shape, and with it in Redact', async () => {
    pic.setWatermark({ text: 'Copy' })
    pic.openTool('crop')
    expect(painted().size).toBe(0)
    pic.cancelTool()

    pic.openTool('perspective')
    await flush()
    expect(painted().size).toBe(0)
    pic.cancelTool()

    pic.openTool('redact')
    expect(painted()).toEqual(new Set(['Copy']))
  })

  it('applies the text over the result, which then has it in its pixels', async () => {
    pic.setWatermark({ text: 'Only for the lease' })
    await applyEdits(pic)
    expect(mocks.exportImage).toHaveBeenCalledWith(expect.objectContaining({
      steps: [],
      watermark: 'Only for the lease',
    }))
    expect(pic.getState().mode).toBe('view')
    expect(painted().size).toBe(0)

    // The history stays, and Edit goes on with the same text
    pic.edit()
    expect(pic.getState()).toMatchObject({
      watermark: { text: 'Only for the lease' },
      canApply: false,
    })
    pic.setWatermark({ text: 'Only for the bank' })
    expect(pic.getState().canApply).toBe(true)
  })
})
