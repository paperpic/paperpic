import type { PaperPic } from './index'
import type { OpenViewer } from './test/viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, flush } from './test/browser'
import { pointer } from './test/events'
import { mocks, releasePreview } from './test/pipeline'
import { announcement, bar, button, handles, openViewer, press, toolButton, viewport } from './test/viewer'

vi.mock('./pipeline/detection', { spy: true })
vi.mock('./pipeline/export', { spy: true })
vi.mock('./pipeline/preview', { spy: true })

// What every tool with a selection of its own does is tested here, with Crop
describe('cropping', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const crop = () => toolButton('Crop')

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
    pic.edit()
  })

  it('shows the handles and its own controls, and hides the rest', () => {
    crop().click()
    expect(pic.getState().activeTool).toBe('crop')
    // Four corners and four sides
    expect(handles()).toHaveLength(8)
    expect(button('Done').hidden).toBe(false)
    expect(button('Done').parentElement!.hidden).toBe(false)
    expect(button('Apply').parentElement!.hidden).toBe(true)
    expect(onChange).toHaveBeenCalled()
  })

  it('moves the focus to the first corner, and back to the button of the tool', () => {
    crop().focus()
    crop().click()
    expect(document.activeElement).toBe(handles()[0])
    button('Cancel this tool').click()
    expect(document.activeElement).toBe(crop())
  })

  it('leaves no trace when cancelled', () => {
    crop().click()
    button('Cancel this tool').click()
    expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: false, canApply: false })
    expect(handles()).toHaveLength(0)
    expect(mocks.renderPreview).not.toHaveBeenCalled()
  })

  it('adds the crop on confirm, and shows the preview at the size of the result', async () => {
    crop().click()
    button('Done').click()
    expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, canApply: true })
    expect(handles()).toHaveLength(0)
    expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
      {
        type: 'crop',
        rect: {
          x: 0.1,
          y: 0.1,
          width: expect.any(Number),
          height: 0.8,
        },
      },
    ])

    await flush()
    expect(pic.getState().image).toEqual({ width: 480, height: 200 })
  })

  it('exports all the edits, and makes the result the image when the history ends with Apply', async () => {
    pic.setOptions({ keepHistory: false })
    crop().click()
    button('Done').click()
    await flush()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
      expect.objectContaining({ type: 'crop' }),
      { type: 'rotate', rotation: 90 },
    ])
    await finishLoading()
    await applying
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      rotation: 0,
      image: { width: 600, height: 250 },
    })
    expect(releasePreview).toHaveBeenCalled()
  })

  it('zooms from its panel, where the corners are placed', () => {
    crop().click()
    const zoom = pic.getState().zoom
    bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom in"]')!.click()
    expect(pic.getState().zoom).toBeGreaterThan(zoom)
    bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom out"]')!.click()
    expect(pic.getState().zoom).toBeCloseTo(zoom)
  })

  it('zooms toward the selected corner, so it stays on screen, and toward the center without one', () => {
    const zoomIn = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom in"]')!.click()
    const topLeft = () => handles()[0]!.style.left
    crop().click()
    const before = topLeft()

    handles()[0]!.click()
    zoomIn()
    expect(topLeft()).toBe(before)

    press('Escape', {}, handles()[0]!)
    pic.fit('image')
    zoomIn()
    expect(topLeft()).not.toBe(before)
  })

  it('ignores other edits while it is open', async () => {
    crop().click()
    pic.rotate(1)
    pic.undo()
    await pic.apply()
    expect(pic.getState()).toMatchObject({ activeTool: 'crop', rotation: 0, canUndo: false })
    expect(mocks.exportImage).not.toHaveBeenCalled()
  })

  it('opens from code a tool that the edit bar does not offer, because tools only chooses its buttons', () => {
    pic.setOptions({
      tools: ['rotate'],
    })
    expect(crop().hidden).toBe(true)
    pic.openTool('crop')
    expect(pic.getState().activeTool).toBe('crop')
  })

  it('cannot open while a preview is on its way', async () => {
    crop().click()
    button('Done').click()
    expect(crop().getAttribute('aria-disabled')).toBe('true')
    pic.openTool('crop')
    expect(pic.getState().activeTool).toBeNull()

    await flush()
    expect(crop().getAttribute('aria-disabled')).toBe('false')
    pic.openTool('crop')
    expect(pic.getState().activeTool).toBe('crop')
  })

  it('closes with Esc, without asking to discard the edit', () => {
    pic.rotate(1)
    crop().click()
    press('Escape', {}, handles()[0]!)
    expect(pic.getState()).toMatchObject({ mode: 'edit', activeTool: null, rotation: 90 })
    expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(true)
  })

  describe('placing a corner without dragging', () => {
    const hint = () => button('Done').parentElement!.textContent
    const tap = (x: number, y: number, time: number) => {
      for (const type of ['pointerdown', 'pointerup']) {
        viewport().dispatchEvent(pointer(type, x, y, { pointerType: 'touch', timeStamp: time }))
      }
    }

    beforeEach(() => {
      crop().click()
    })

    it('moves the selected corner to a tap on the image, and the tap does not zoom', () => {
      const before = handles()[0]!.getAttribute('style')
      handles()[0]!.click()
      expect(hint()).toContain('Top left corner: tap where it goes')

      tap(40, 40, 0)
      tap(40, 40, 100)
      expect(handles()[0]!.getAttribute('style')).not.toBe(before)
      expect(handles()[0]!.getAttribute('aria-pressed')).toBe('false')
      expect(announcement()).toMatch(/^Top left corner: \d+, \d+$/)
      expect(hint()).toContain('Drag the corners or the sides')
      expect(pic.getState()).toMatchObject({ activeTool: 'crop', fit: 'image' })
    })

    it('reports the hint in the state, for an interface of its own, and emits change when it changes', () => {
      expect(pic.getState().hint).toBe('Drag the corners or the sides')
      onChange.mockClear()

      handles()[0]!.click()
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hint: 'Top left corner: tap where it goes' }))

      tap(40, 40, 0)
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hint: 'Drag the corners or the sides' }))

      // The close reports the state once, without the hint
      handles()[1]!.click()
      onChange.mockClear()
      button('Cancel this tool').click()
      expect(onChange).toHaveBeenCalledOnce()
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ activeTool: null, hint: null }))
    })

    it('leaves a tap alone when no corner is selected', () => {
      const before = handles().map(handle => handle.getAttribute('style'))
      tap(40, 40, 0)
      expect(handles().map(handle => handle.getAttribute('style'))).toEqual(before)
    })

    it('lets go of the corner with the first Esc, and closes the tool with the second', () => {
      handles()[1]!.click()
      press('Escape', {}, handles()[1]!)
      expect(pic.getState().activeTool).toBe('crop')
      expect(handles()[1]!.getAttribute('aria-pressed')).toBe('false')
      expect(hint()).toContain('Drag the corners or the sides')

      press('Escape', {}, handles()[1]!)
      expect(pic.getState().activeTool).toBeNull()
    })
  })

  it('confirms with Enter on a corner or the viewer', () => {
    crop().click()
    press('Enter', {}, handles()[1]!)
    expect(pic.getState()).toMatchObject({ activeTool: null, canApply: true })
  })

  it('closes when the edit ends', () => {
    crop().click()
    pic.cancel()
    expect(pic.getState()).toMatchObject({ mode: 'view', activeTool: null })
    expect(handles()).toHaveLength(0)
  })

  it('closes when the source changes', () => {
    crop().click()
    pic.setOptions({ src: '/another.jpg' })
    expect(pic.getState().activeTool).toBeNull()
    expect(handles()).toHaveLength(0)
  })
})
