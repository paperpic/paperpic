import type { PaperPic } from '../../index'
import type { ViewPoint } from '../../state/view'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flush } from '../browser'
import { pointer } from '../events'
import { mocks, preview, releasePreview } from '../pipeline'
import { announcement, bar, button, control, handles, openViewer, toolButton, viewport } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('redacting', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  const redact = () => toolButton('Redact')

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
    mocks.renderPreview.mockImplementation(async () => preview({ width: 600, height: 250 }))
    pic.edit()
  })

  it('opens with corners, a hint and the choice of color, and no edit yet', () => {
    redact().click()
    expect(pic.getState()).toMatchObject({
      activeTool: 'redact',
      hint: 'Draw an area over what to hide',
      redaction: { color: 'black' },
      canUndo: false,
    })
    expect(handles()).toHaveLength(5)
    expect(container.querySelector('.paperpic-area[data-paperpic-control="redactArea"]')).not.toBeNull()
    expect(control('redactBlack').getAttribute('aria-pressed')).toBe('true')
    expect(control('redactBlack').parentElement!.hidden).toBe(false)
    expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.hidden).toBe(true)
    expect(mocks.renderPreview).not.toHaveBeenCalled()
  })

  it('draws the area with a drag, even one that starts on it, and then pans with the next one', () => {
    const area = () => container.querySelector<HTMLElement>('.paperpic-area')!
    const drag = (target: Element, from: ViewPoint, to: ViewPoint) => {
      target.dispatchEvent(pointer('pointerdown', from.x, from.y))
      target.dispatchEvent(pointer('pointermove', to.x, to.y))
      target.dispatchEvent(pointer('pointerup', to.x, to.y))
    }
    redact().click()
    expect(viewport().classList.contains('paperpic-viewport-drawable')).toBe(true)
    const start = area().style.cssText

    drag(area(), { x: 60, y: 60 }, { x: 120, y: 90 })
    const drawn = area().style.cssText
    expect(drawn).not.toBe(start)
    expect(announcement()).toMatch(/^Area: \d+, \d+$/)
    expect(viewport().classList.contains('paperpic-viewport-drawable')).toBe(false)

    drag(viewport(), { x: 10, y: 10 }, { x: 40, y: 40 })
    expect(area().style.cssText).toBe(drawn)

    button('Cancel this tool').click()
    redact().click()
    expect(viewport().classList.contains('paperpic-viewport-drawable')).toBe(true)
  })

  it('leaves one area with Done, which the preview covers over the tones', () => {
    redact().click()
    control('redactWhite').click()
    expect(pic.getState().redaction.color).toBe('white')
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
      redaction: { color: 'white' },
    }))
    button('Done').click()

    expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, canApply: true })
    const [, steps, tone, redaction] = mocks.renderPreview.mock.calls[0]!
    expect(steps).toEqual([])
    expect(tone).toBeNull()
    expect(redaction).toEqual({
      type: 'redact',
      areas: [
        expect.objectContaining({ color: 'white' }),
      ],
    })
  })

  it('keeps its color for the next area, and goes back to the image with Undo', async () => {
    pic.setRedaction({ color: 'white' })
    pic.openTool('redact')
    expect(control('redactWhite').getAttribute('aria-pressed')).toBe('true')
    pic.confirmTool()
    await flush()

    pic.undo()
    expect(releasePreview).toHaveBeenCalledOnce()
    expect(pic.getState()).toMatchObject({
      canApply: false,
      redaction: { color: 'white' },
    })
  })

  it('exports the areas last, after black and white', async () => {
    pic.openTool('redact')
    pic.confirmTool()
    pic.setFinish({ mode: 'mono' })
    void pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0].steps.map(({ type }) => type)).toEqual(['threshold', 'redact'])
  })

  it('rejects a color it does not know, and reports no change for the same one', () => {
    expect(() => pic.setRedaction({ color: 'red' as 'black' })).toThrow(/color must be one of 'black', 'white', got red/)
    onChange.mockClear()
    pic.setRedaction({ color: 'black' })
    pic.setRedaction({})
    expect(onChange).not.toHaveBeenCalled()
  })
})
