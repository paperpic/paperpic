import type { PaperPic } from '../../index'
import type { OpenViewer } from '../viewer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_LABELS } from '../../ui/labels'
import { finishLoading, flush } from '../browser'
import { mocks } from '../pipeline'
import { announcement, bar, button, buttonWithText, openViewer, press, toolbar, toolButton, viewport } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('editing', () => {
  let container: HTMLElement
  let onChange: OpenViewer['onChange']
  let pic: PaperPic

  beforeEach(async () => {
    ({ container, onChange, pic } = await openViewer())
  })

  it('starts from the pencil, which is hidden while editing', () => {
    expect(button('Edit').hidden).toBe(false)
    expect(bar().hidden).toBe(true)

    button('Edit').click()

    expect(pic.getState().mode).toBe('edit')
    expect(button('Edit').hidden).toBe(true)
    expect(bar().hidden).toBe(false)
    expect(onChange).toHaveBeenCalledOnce()
    expect(announcement()).toBe('Editing')
  })

  it('hides the toolbar while editing, so nothing covers the image', () => {
    pic.edit()
    expect(toolbar().hidden).toBe(true)
    pic.cancel()
    expect(toolbar().hidden).toBe(false)
  })

  it('has no pencil in a read-only viewer, and cannot start editing', () => {
    pic.setOptions({ editable: false })
    expect(button('Edit').hidden).toBe(true)
    pic.edit()
    expect(pic.getState().mode).toBe('view')
  })

  it('cannot start editing without an image', () => {
    pic.setOptions({ src: undefined })
    expect(button('Edit').hidden).toBe(true)
    pic.edit()
    expect(pic.getState().mode).toBe('view')
  })

  it('rotates at once, undoes and redoes', () => {
    pic.edit()
    expect(pic.getState()).toMatchObject({ canUndo: false, canRedo: false, canApply: false })

    pic.rotate(1)
    expect(pic.getState()).toMatchObject({ rotation: 90, canUndo: true, canApply: true })

    pic.undo()
    expect(pic.getState()).toMatchObject({
      rotation: 0,
      canUndo: false,
      canRedo: true,
      canApply: false,
    })

    pic.redo()
    expect(pic.getState()).toMatchObject({ rotation: 90, canUndo: true, canRedo: false })
  })

  it('offers one rotate button in the bar, to the left, and none in the toolbar', () => {
    pic.edit()
    const rotateLeft = toolButton('Rotate left')
    expect(bar().querySelector('[aria-label="Rotate right"]')).toBeNull()
    expect(button('Rotate left').hidden).toBe(true)

    rotateLeft.click()
    expect(pic.getState().rotation).toBe(270)
    rotateLeft.click()
    expect(pic.getState().rotation).toBe(180)
  })

  it('has nothing to apply when the rotations cancel out', () => {
    pic.edit()
    pic.rotate(1)
    pic.rotate(-1)
    expect(pic.getState()).toMatchObject({ canUndo: true, canApply: false })
    expect(button('Apply').getAttribute('aria-disabled')).toBe('true')
  })

  it('does not edit outside the edit mode', () => {
    pic.rotate(1)
    pic.undo()
    pic.redo()
    pic.cancel()
    expect(pic.getState()).toMatchObject({ mode: 'view', rotation: 0, canUndo: false })
  })

  it('shows the mode and the open tool to CSS, in public data attributes', () => {
    const root = container.querySelector<HTMLElement>('.paperpic')!
    pic.edit()
    expect(root.getAttribute('data-paperpic-mode')).toBe('edit')
    expect(root.hasAttribute('data-paperpic-tool')).toBe(false)

    pic.openTool('adjust')
    expect(root.getAttribute('data-paperpic-tool')).toBe('adjust')
    pic.cancelTool()
    expect(root.hasAttribute('data-paperpic-tool')).toBe(false)

    pic.cancel()
    expect(root.getAttribute('data-paperpic-mode')).toBe('view')
    expect(root.getAttribute('data-paperpic-status')).toBe('ready')
  })

  describe('cancelling', () => {
    it('leaves at once when there is nothing to lose', () => {
      pic.edit()
      button('Cancel').click()
      expect(pic.getState().mode).toBe('view')
    })

    it('asks first when there are changes', () => {
      pic.edit()
      pic.rotate(1)
      button('Cancel').click()

      expect(pic.getState().mode).toBe('edit')
      expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(false)
      expect(document.activeElement!.textContent).toBe('Keep editing')
    })

    it('keeps the work when the user changes their mind', () => {
      pic.edit()
      pic.rotate(1)
      button('Cancel').click()
      buttonWithText('Keep editing').click()

      expect(pic.getState()).toMatchObject({ mode: 'edit', rotation: 90 })
      expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(true)
      expect(document.activeElement).toBe(button('Cancel'))
    })

    it('discards when the user confirms, and restores the rotation', () => {
      pic.edit()
      pic.rotate(1)
      button('Cancel').click()
      buttonWithText('Discard').click()

      expect(pic.getState()).toMatchObject({ mode: 'view', rotation: 0, canUndo: false })
      expect(bar().hidden).toBe(true)
    })

    it('does not ask from the public method, which belongs to custom interfaces', () => {
      pic.edit()
      pic.rotate(1)
      pic.cancel()
      expect(pic.getState().mode).toBe('view')
    })
  })

  describe('with the keyboard', () => {
    beforeEach(() => pic.edit())

    it('undoes and redoes', () => {
      pic.rotate(1)
      press('z', { ctrlKey: true })
      expect(pic.getState().rotation).toBe(0)
      press('z', { ctrlKey: true, shiftKey: true })
      expect(pic.getState().rotation).toBe(90)
    })

    it('asks before Esc loses changes, and a second Esc keeps editing', () => {
      pic.rotate(1)
      press('Escape')
      const keep = buttonWithText('Keep editing')
      expect(document.activeElement).toBe(keep)

      press('Escape', {}, keep)
      expect(pic.getState().mode).toBe('edit')
      expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(true)
    })

    it('applies with Enter on the viewer, and not on a button', async () => {
      pic.rotate(1)
      press('Enter', {}, button('Undo'))
      expect(mocks.exportImage).not.toHaveBeenCalled()

      press('Enter')
      await flush()
      expect(mocks.exportImage).toHaveBeenCalledOnce()
      await finishLoading()
    })
  })

  it('leaves the browser shortcuts alone outside the edit mode', () => {
    const event = new KeyboardEvent('keydown', {
      key: 'z',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    viewport().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('does not take Esc when a custom interface replaces the bar', () => {
    pic.setOptions({ toolbar: false })
    pic.edit()
    pic.rotate(1)
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    viewport().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(pic.getState().mode).toBe('edit')
    expect(bar().hidden).toBe(true)
  })

  it('moves the keyboard focus to the bar and back to the pencil', () => {
    button('Edit').focus()
    pic.edit()
    expect(document.activeElement).toBe(button('Cancel'))
    pic.cancel()
    expect(document.activeElement).toBe(button('Edit'))
  })

  it('does not steal the focus from a custom interface outside the viewer', () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    pic.edit()
    expect(document.activeElement).toBe(outside)
  })

  it('does not apply setOptions as a user action', () => {
    pic.edit()
    onChange.mockClear()
    pic.setOptions({ alt: 'Another' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('discards the edit when the source changes', async () => {
    pic.edit()
    pic.rotate(1)
    pic.setOptions({ src: '/another.jpg' })
    expect(pic.getState()).toMatchObject({ mode: 'view', canUndo: false })
    await finishLoading()
    expect(pic.getState().rotation).toBe(0)
  })

  it('discards the edit when editing stops being available', () => {
    pic.edit()
    pic.rotate(1)
    pic.setOptions({ editable: false })
    expect(pic.getState()).toMatchObject({ mode: 'view', rotation: 0, canUndo: false })
  })

  it('offers only the chosen tools', () => {
    pic.edit()
    pic.setOptions({ tools: [] })
    expect(toolButton('Rotate left').hidden).toBe(true)
    pic.setOptions({ tools: undefined })
    expect(toolButton('Rotate left').hidden).toBe(false)
  })

  describe('controls and icons', () => {
    /** The text that names a control: its accessible name, or its text. */
    const nameOf = (control: HTMLElement) => control.getAttribute('aria-label') ?? control.textContent

    it('names every control in data-paperpic-control with the key of its label', () => {
      pic.edit()
      pic.openTool('crop')
      const controls = [
        ...container.querySelectorAll<HTMLElement>('button, input'),
      ]
      expect(controls.length).toBeGreaterThan(20)

      for (const control of controls) {
        const key = control.dataset.paperpicControl as keyof typeof DEFAULT_LABELS
        expect(DEFAULT_LABELS).toHaveProperty(key)
        expect(nameOf(control)).toBe(DEFAULT_LABELS[key])
      }
    })

    it('puts each icon on its buttons, before their text', () => {
      pic.setOptions({
        icons: {
          apply: '<svg data-icon="check"></svg>',
          rotateDocument: '<svg data-icon="turn"></svg>',
        },
      })

      const apply = button('Apply')
      expect(apply.firstElementChild!.getAttribute('data-icon')).toBe('check')
      expect(apply.textContent).toBe('Apply')
      expect(button('Done').querySelector('[data-icon="check"]')).not.toBeNull()
      expect(toolButton('Rotate left').querySelector('[data-icon="turn"]')).not.toBeNull()
      expect(container.querySelector('.paperpic-toolbar [data-icon="turn"]')).toBeNull()

      pic.setOptions({
        icons: { apply: '' },
      })
      expect(apply.querySelector('.paperpic-icon')).toBeNull()
      expect(apply.textContent).toBe('Apply')
    })
  })
})
