import type { PaperPic } from '../../index'
import type { Quad } from '../../processing/types'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_LABELS } from '../../ui/labels'
import { finishLoading, flush } from '../browser'
import { mocks } from '../pipeline'
import { announcement, button, control, handles, openViewer, press } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('straightening', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const moveCorner = () => press('ArrowRight', {}, handles()[0])

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
    pic.edit()
  })

  it('waits in Straighten until a corner moves, and reports when Done becomes available', () => {
    expect(pic.getState().canConfirm).toBe(false)
    pic.openTool('perspective')
    expect(pic.getState().canConfirm).toBe(false)
    expect(button('Done').getAttribute('aria-disabled')).toBe('true')

    pic.confirmTool()
    expect(pic.getState()).toMatchObject({ activeTool: 'perspective', canUndo: false })
    expect(container.textContent).toContain('Drag each corner to a corner of the document')

    onChange.mockClear()
    moveCorner()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canConfirm: true }))
    expect(button('Done').getAttribute('aria-disabled')).toBe('false')
    moveCorner()
    expect(onChange).toHaveBeenCalledOnce()

    pic.confirmTool()
    expect(pic.getState()).toMatchObject({ activeTool: null, canConfirm: false, canUndo: true })
  })

  it.each(['crop', 'redact', 'adjust', 'finish'] as const)('never makes Done wait in %s', (id) => {
    pic.openTool(id)
    expect(pic.getState().canConfirm).toBe(true)
  })

  describe('finding the document in Straighten', () => {
    const sheet: Quad = [
      { x: 0.2, y: 0.1 },
      { x: 0.7, y: 0.2 },
      { x: 0.8, y: 0.9 },
      { x: 0.1, y: 1 },
    ]
    const found = 'Document found. Check its corners'

    beforeEach(() => {
      mocks.findDocument.mockResolvedValue(sheet)
      // Nothing paints here, so the corners would never end their slide
      vi.stubGlobal('matchMedia', () => ({ matches: false }))
    })

    it('places the corners on it, and makes Done available without a move', async () => {
      pic.openTool('perspective')
      expect(pic.getState().canConfirm).toBe(false)
      onChange.mockClear()
      await flush()

      // At a zoom of 0.5 the image starts at 0, 12.5 of a viewer of 300 by 150
      expect(handles().map(({ style }) => [style.left, style.top])).toEqual([
        ['60px', '25px'],
        ['210px', '37.5px'],
        ['240px', '125px'],
        ['30px', '137.5px'],
      ])
      expect(pic.getState()).toMatchObject({ canConfirm: true, hint: found })
      expect(button('Done').getAttribute('aria-disabled')).toBe('false')
      expect(button('Done').hasAttribute('aria-describedby')).toBe(false)
      expect(button('Done').parentElement!.textContent).toContain(found)
      expect(announcement()).toBe(found)
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ canConfirm: true, hint: found }))

      pic.confirmTool()
      expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
        expect.objectContaining({ type: 'perspective', quad: sheet }),
      ])
      expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, hint: null })
    })

    it('reports each change once', async () => {
      pic.openTool('perspective')
      onChange.mockClear()
      await flush()
      expect(onChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canConfirm: true, hint: found }))
    })

    it('leaves no hint behind when the app confirms it at once', async () => {
      pic.on('change', ({ activeTool, canConfirm }) => {
        if (activeTool === 'perspective' && canConfirm) {
          pic.confirmTool()
        }
      })
      pic.openTool('perspective')
      await flush()
      expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, hint: null })
      pic.openTool('crop')
      expect(pic.getState().hint).toBe(DEFAULT_LABELS.cropHint)
      expect(button('Done').parentElement!.textContent).toContain(DEFAULT_LABELS.cropHint)
    })

    it('says it in the language of new labels', async () => {
      pic.openTool('perspective')
      await flush()
      pic.setOptions({
        labels: { perspectiveFound: 'Documento encontrado' },
      })
      expect(pic.getState().hint).toBe('Documento encontrado')
      expect(button('Done').parentElement!.textContent).toContain('Documento encontrado')
    })

    it('looks at the image with the edits of its shape, and without its tones', async () => {
      pic.rotate(1)
      pic.setAdjustments({ brightness: 0.5 })
      await flush()
      pic.openTool('redact')
      pic.confirmTool()
      await flush()
      expect(mocks.findDocument).not.toHaveBeenCalled()
      pic.openTool('perspective')
      expect(mocks.findDocument).toHaveBeenCalledOnce()
      const [image, steps] = mocks.findDocument.mock.calls[0]!
      expect(image).toMatchObject({ width: 600, height: 250 })
      expect(steps).toEqual([
        { type: 'rotate', rotation: 90 },
      ])
    })

    it('places the corners on the image as the user sees it, turned', async () => {
      pic.rotate(1)
      pic.openTool('perspective')
      await flush()
      pic.confirmTool()
      expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
        { type: 'rotate', rotation: 90 },
        expect.objectContaining({ type: 'perspective', quad: sheet }),
      ])
    })

    it('looks for it each time Straighten opens, and leaves no trace when cancelled', async () => {
      pic.openTool('perspective')
      await flush()
      pic.cancelTool()
      expect(pic.getState()).toMatchObject({ canUndo: false, hint: null, canConfirm: false })
      pic.openTool('perspective')
      expect(pic.getState().canConfirm).toBe(false)
      await flush()
      expect(pic.getState().canConfirm).toBe(true)
      expect(mocks.findDocument).toHaveBeenCalledTimes(2)
    })

    it('ignores a document that arrives once the tool is closed, or the viewer destroyed', async () => {
      pic.openTool('perspective')
      pic.cancelTool()
      onChange.mockClear()
      await flush()
      expect(onChange).not.toHaveBeenCalled()
      expect(announcement()).not.toBe(found)

      pic.openTool('perspective')
      pic.destroy()
      await flush()
      expect(announcement).toThrow()
    })

    it('never looks for it in the other tools', () => {
      for (const id of ['crop', 'redact', 'adjust', 'finish'] as const) {
        pic.openTool(id)
        pic.cancelTool()
      }
      expect(mocks.findDocument).not.toHaveBeenCalled()
    })
  })

  it('gives the result of Straighten the paper size on its panel, over the proportions the consumer knows', async () => {
    pic.setOptions({ aspectRatio: 0.5 })
    pic.openTool('perspective')
    control('paperA4').click()
    expect(pic.getState().paper).toEqual({ size: 'a4' })
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      paper: { size: 'a4' },
    }))
    // A paper size alone says nothing about where the document is
    expect(pic.getState().canConfirm).toBe(false)
    moveCorner()
    pic.confirmTool()

    expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
      expect.objectContaining({
        type: 'perspective',
        aspectRatio: expect.closeTo(297 / 210),
      }),
    ])
  })

  it('starts in the automatic proportions each time Straighten opens', () => {
    pic.openTool('perspective')
    pic.setPaper({ size: 'card' })
    pic.cancelTool()
    expect(pic.getState().paper).toEqual({ size: 'auto' })
    pic.openTool('perspective')
    expect(pic.getState().paper).toEqual({ size: 'auto' })
  })

  it('ignores a paper size out of Straighten or already in use, and rejects one it does not know', () => {
    onChange.mockClear()
    pic.setPaper({ size: 'a4' })
    expect(pic.getState().paper).toEqual({ size: 'auto' })
    pic.openTool('crop')
    onChange.mockClear()
    pic.setPaper({ size: 'a4' })
    pic.cancelTool()
    pic.openTool('perspective')
    onChange.mockClear()
    pic.setPaper({ size: 'auto' })
    pic.setPaper({})
    expect(onChange).not.toHaveBeenCalled()
    expect(() => pic.setPaper({ size: 'a3' as 'a4' })).toThrow(/size must be one of 'auto', 'a4', 'letter', 'card', got a3/)
  })

  it('straightens with the proportions the consumer knows, and exports them', async () => {
    pic.setOptions({ aspectRatio: 0.5 })
    pic.openTool('perspective')
    expect(pic.getState().activeTool).toBe('perspective')
    moveCorner()
    button('Done').click()
    await flush()

    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
      expect.objectContaining({ type: 'perspective', aspectRatio: 0.5 }),
    ])
    await finishLoading()
    await applying
  })

  it('tells the user how to use the perspective tool', () => {
    pic.openTool('perspective')
    expect(button('Done').parentElement!.textContent).toContain('Drag each corner to a corner of the document')
  })
})
