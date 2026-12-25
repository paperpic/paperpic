import type { AxeResults } from 'axe-core'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PaperPic } from '../../index'
import { finishLoading, flush, stubBrowser } from '../browser'
import { mocks, stubPipeline } from '../pipeline'
import { addContainer, button, control } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

/** One line per broken rule and element, so a failure says what to fix. */
function describeViolations(results: AxeResults): string[] {
  return results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))
}

describe('accessibility', () => {
  let container: HTMLElement
  let pic: PaperPic

  const audit = async () => describeViolations(await axe.run(container, {
    rules: {
      // Needs layout and painting, which happy-dom lacks. The spec lists the contrast of the tokens, checked by hand
      'color-contrast': { enabled: false },
      // Landmarks belong to the page that hosts the component
      'region': { enabled: false },
    },
  }))

  beforeEach(() => {
    stubBrowser()
    stubPipeline()
    container = addContainer()
    pic = new PaperPic(container, { src: '/receipt.jpg', alt: 'Receipt from 5 November', download: true })
  })

  afterEach(() => {
    pic.destroy()
  })

  it('has no violations while the image loads', async () => {
    expect(await audit()).toEqual([])
  })

  it('has no violations in the viewer', async () => {
    await finishLoading()
    expect(await audit()).toEqual([])
  })

  it('has no violations without a description of the image', async () => {
    await finishLoading()
    pic.setOptions({ alt: undefined })
    expect(await audit()).toEqual([])
  })

  it('has no violations in a read-only viewer', async () => {
    await finishLoading()
    pic.setOptions({ editable: false })
    expect(await audit()).toEqual([])
  })

  it('has no violations in the edit mode', async () => {
    await finishLoading()
    pic.edit()
    expect(await audit()).toEqual([])
  })

  it.each(['crop', 'perspective', 'redact'] as const)('has no violations with the corner handles of %s', async (tool) => {
    await finishLoading()
    pic.edit()
    pic.openTool(tool)
    expect(await audit()).toEqual([])
  })

  it('has no violations with the corners on a document that Straighten found', async () => {
    mocks.findDocument.mockResolvedValue([
      { x: 0.2, y: 0.1 },
      { x: 0.7, y: 0.2 },
      { x: 0.8, y: 0.9 },
      { x: 0.1, y: 1 },
    ])
    await finishLoading()
    pic.edit()
    pic.openTool('perspective')
    await flush()
    expect(pic.getState().canConfirm).toBe(true)
    expect(await audit()).toEqual([])
  })

  it('has no violations with a selected corner', async () => {
    await finishLoading()
    pic.edit()
    pic.openTool('crop')
    container.querySelector<HTMLButtonElement>('.paperpic-handle')!.click()
    expect(container.querySelector('[aria-pressed="true"].paperpic-handle')).not.toBeNull()
    expect(await audit()).toEqual([])
  })

  it('has no violations with the ruler of Clean up', async () => {
    await finishLoading()
    pic.edit()
    button('Clean up').click()
    await flush()
    expect(await audit()).toEqual([])
  })

  it('has no violations with the finishes and the ruler of Clean up', async () => {
    await finishLoading()
    pic.edit()
    button('Clean up').click()
    await flush()
    expect(control('finishMono').getAttribute('aria-pressed')).toBe('true')
    expect(await audit()).toEqual([])
  })

  it('has no violations with the ruler and the choice of Adjust', async () => {
    await finishLoading()
    pic.edit()
    button('Adjust').click()
    await flush()
    expect(await audit()).toEqual([])
  })

  it('has no violations with the named field of Watermark, which takes the focus', async () => {
    await finishLoading()
    pic.edit()
    button('Watermark').focus()
    button('Watermark').click()
    const field = control<HTMLInputElement>('watermarkText')
    expect(field.getAttribute('aria-label')).toBe('Watermark text')
    expect(document.activeElement).toBe(field)
    expect(await audit()).toEqual([])
  })

  it('confirms and cancels Watermark from its field with Enter and Esc', async () => {
    await finishLoading()
    pic.edit()
    button('Watermark').focus()
    button('Watermark').click()
    const field = control<HTMLInputElement>('watermarkText')
    field.value = 'Only for the lease'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(pic.getState().activeTool).toBeNull()
    expect(pic.getState().watermark.text).toBe('Only for the lease')

    button('Watermark').focus()
    button('Watermark').click()
    field.value = 'Something else'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(pic.getState().activeTool).toBeNull()
    expect(pic.getState().watermark.text).toBe('Only for the lease')
  })

  it('has no violations with a watermark in use, whose dot has a description', async () => {
    await finishLoading()
    pic.edit()
    pic.setWatermark({ text: 'Only for the lease' })
    expect(button('Watermark').getAttribute('aria-describedby')).not.toBeNull()
    expect(await audit()).toEqual([])
  })

  it('has no violations with a tool in use, whose dot has a description', async () => {
    await finishLoading()
    pic.edit()
    pic.setFinish({ mode: 'mono' })
    await flush()
    expect(button('Clean up').getAttribute('aria-describedby')).not.toBeNull()
    // Adjust, disabled in black and white, says why
    expect(button('Adjust').getAttribute('aria-describedby')).not.toBeNull()
    expect(await audit()).toEqual([])
  })

  it('has no violations while asking to discard the changes', async () => {
    await finishLoading()
    pic.edit()
    pic.rotate(1)
    button('Cancel').click()
    expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(false)
    expect(await audit()).toEqual([])
  })
})
