import type { Mock } from 'vitest'
import type { EditBarCommands, EditBarState } from './edit-bar'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOOLS } from '../tools'
import { EditBar } from './edit-bar'
import { DEFAULT_ICONS } from './icons'
import { DEFAULT_LABELS } from './labels'

const state: EditBarState = {
  adjustments: { brightness: 0, contrast: 0 },
  busy: false,
  canApply: false,
  canConfirm: true,
  canOpenTool: true,
  canRedo: false,
  canUndo: false,
  canZoomIn: true,
  canZoomOut: true,
  finish: { mode: 'original', sensitivity: 0.5 },
  hint: null,
  paper: { size: 'auto' },
  redaction: { color: 'black' },
  watermark: { text: '' },
}

const tool = (id: string) => TOOLS.find(candidate => candidate.id === id)!

describe('editBar', () => {
  let commands: { [K in keyof EditBarCommands]: Mock<EditBarCommands[K]> }
  let bar: EditBar

  const control = (name: string) => bar.element.querySelector<HTMLElement>(`[data-paperpic-control="${name}"]`)!
  const button = (name: string) => control(name) as HTMLButtonElement
  const disabled = (name: string) => button(name).getAttribute('aria-disabled') === 'true'
  const part = (className: string) => bar.element.querySelector<HTMLElement>(`.${className}`)!
  const controls = () => part('paperpic-edit-controls')
  const panel = () => part('paperpic-edit-tool')
  const confirmation = () => part('paperpic-edit-confirmation')
  const ruler = (name: string) => control(name).closest<HTMLElement>('.paperpic-ruler')!
  const shownRuler = () => panel().querySelector<HTMLInputElement>('.paperpic-ruler:not([hidden]) input')!
  const option = (name: string) => panel().querySelector<HTMLButtonElement>(`.paperpic-edit-option[data-paperpic-control="${name}"]`)!

  beforeEach(() => {
    commands = {
      apply: vi.fn(),
      cancel: vi.fn(),
      cancelTool: vi.fn(),
      confirmTool: vi.fn(),
      redo: vi.fn(),
      runTool: vi.fn(),
      setAdjustment: vi.fn(),
      setFinish: vi.fn(),
      setPaper: vi.fn(),
      setRedaction: vi.fn(),
      setWatermark: vi.fn(),
      undo: vi.fn(),
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
    }
    bar = new EditBar(commands, TOOLS, DEFAULT_LABELS)
    document.body.replaceChildren(bar.element)
    bar.setVisible(true)
    bar.update(state)
  })

  it('starts hidden, with a named toolbar of the usual controls', () => {
    expect(new EditBar(commands, TOOLS, DEFAULT_LABELS).element.hidden).toBe(true)
    expect(controls().getAttribute('role')).toBe('toolbar')
    expect(controls().getAttribute('aria-label')).toBe(DEFAULT_LABELS.editBar)
    expect(panel().hidden).toBe(true)
    expect(confirmation().hidden).toBe(true)
  })

  it('has a button per action of each tool, which runs it', () => {
    const actions = TOOLS.flatMap(({ actions }) => actions)
    for (const { id } of actions) {
      expect(button(id).getAttribute('aria-label')).toBe(DEFAULT_LABELS[id])
      button(id).click()
    }
    expect(commands.runTool.mock.calls.map(([run]) => run)).toEqual(actions.map(({ run }) => run))
  })

  it('runs Undo, Redo and Apply only while they are allowed', () => {
    button('undo').click()
    button('redo').click()
    button('apply').click()
    expect(commands.undo).not.toHaveBeenCalled()
    expect(commands.redo).not.toHaveBeenCalled()
    expect(commands.apply).not.toHaveBeenCalled()

    bar.update({
      ...state,
      canUndo: true,
      canRedo: true,
      canApply: true,
    })
    button('undo').click()
    button('redo').click()
    button('apply').click()
    expect(commands.undo).toHaveBeenCalledOnce()
    expect(commands.redo).toHaveBeenCalledOnce()
    expect(commands.apply).toHaveBeenCalledOnce()
  })

  it('disables everything while busy', () => {
    bar.update({
      ...state,
      busy: true,
      canUndo: true,
      canRedo: true,
      canApply: true,
    })
    for (const name of [
      'undo',
      'redo',
      'apply',
      'cancel',
      'crop',
      'flip',
    ]) {
      expect(disabled(name)).toBe(true)
    }
  })

  it('disables only the tools with a selection while one cannot open', () => {
    bar.update({ ...state, canOpenTool: false })
    expect(disabled('crop')).toBe(true)
    expect(disabled('perspective')).toBe(true)
    expect(disabled('flip')).toBe(false)
  })

  it('disables Adjust in black and white, and not in gray', () => {
    bar.update({
      ...state,
      finish: { mode: 'mono', sensitivity: 0.5 },
    })
    expect(disabled('adjust')).toBe(true)
    bar.update({
      ...state,
      finish: { mode: 'gray', sensitivity: 0.5 },
    })
    expect(disabled('adjust')).toBe(false)
  })

  it('marks the tools whose setting is in effect, for the eyes and for screen readers', () => {
    const dot = (name: string) => button(name).querySelector<HTMLElement>('.paperpic-edit-dot')!
    expect(dot('adjust').hidden).toBe(true)
    expect(button('adjust').hasAttribute('aria-describedby')).toBe(false)

    bar.update({
      ...state,
      adjustments: { brightness: 0.2, contrast: 0 },
    })
    expect(dot('adjust').hidden).toBe(false)
    const description = document.getElementById(button('adjust').getAttribute('aria-describedby')!)!
    expect(description.textContent).toBe(DEFAULT_LABELS.inUse)

    // Black and white has tones of its own, so Adjust says why it cannot open instead
    bar.update({
      ...state,
      adjustments: { brightness: 0.2, contrast: 0 },
      finish: { mode: 'mono', sensitivity: 0.5 },
    })
    expect(dot('adjust').hidden).toBe(true)
    const reason = document.getElementById(button('adjust').getAttribute('aria-describedby')!)!
    expect(reason.textContent).toBe(DEFAULT_LABELS.adjustUnavailable)
    expect(reason.hidden).toBe(true)
    expect(dot('finish').hidden).toBe(false)

    bar.update({
      ...state,
      finish: { mode: 'gray', sensitivity: 0.5 },
    })
    expect(dot('finish').hidden).toBe(false)

    bar.update({
      ...state,
      watermark: { text: 'Only for the lease' },
    })
    expect(dot('watermark').hidden).toBe(false)

    bar.update(state)
    expect(button('adjust').hasAttribute('aria-describedby')).toBe(false)
    expect(dot('watermark').hidden).toBe(true)
    expect(button('crop').querySelector('.paperpic-edit-dot')).toBeNull()
  })

  it('shows only the tools chosen', () => {
    bar.setTools(['crop', 'flip'])
    expect(button('crop').hidden).toBe(false)
    expect(button('flip').hidden).toBe(false)
    expect(button('perspective').hidden).toBe(true)
    expect(button('adjust').hidden).toBe(true)
  })

  describe('the panel of a tool', () => {
    it('shows the corners, hint and name of a tool with a selection', () => {
      bar.setActiveTool(tool('crop'))
      expect(controls().hidden).toBe(true)
      expect(panel().hidden).toBe(false)
      expect(panel().getAttribute('aria-label')).toBe(DEFAULT_LABELS.crop)
      expect(part('paperpic-edit-corners').hidden).toBe(false)
      expect(part('paperpic-edit-title').hidden).toBe(false)
      expect(ruler('brightness').hidden).toBe(true)
      expect(ruler('finishSensitivity').hidden).toBe(true)

      bar.setActiveTool(null)
      expect(controls().hidden).toBe(false)
      expect(panel().hidden).toBe(true)
    })

    it('shows the hint of the state, until another replaces it', () => {
      const hint = () => part('paperpic-edit-corners').querySelector('.paperpic-edit-message')!.textContent
      bar.setActiveTool(tool('perspective'))
      bar.update({ ...state, hint: DEFAULT_LABELS.perspectiveHint })
      expect(hint()).toBe(DEFAULT_LABELS.perspectiveHint)
      bar.setHint('Tap where it goes')
      expect(hint()).toBe('Tap where it goes')
      bar.setHint(null)
      expect(hint()).toBe('')
    })

    it('runs the zoom buttons while they are allowed, and Cancel and Done', () => {
      bar.setActiveTool(tool('crop'))
      bar.updateView({ canZoomIn: false, canZoomOut: true })
      button('zoomIn').click()
      button('zoomOut').click()
      button('cancelTool').click()
      button('confirm').click()
      expect(commands.zoomIn).not.toHaveBeenCalled()
      expect(commands.zoomOut).toHaveBeenCalledOnce()
      expect(commands.cancelTool).toHaveBeenCalledOnce()
      expect(commands.confirmTool).toHaveBeenCalledOnce()
    })

    it('shows the corners of Redact with its colors in place of its name, the one in use pressed', () => {
      const pressed = (name: string) => option(name).getAttribute('aria-pressed')
      const colors = () => option('redactBlack').parentElement!
      bar.setActiveTool(tool('crop'))
      expect(colors().hidden).toBe(true)

      bar.setActiveTool(tool('redact'))
      expect(part('paperpic-edit-corners').hidden).toBe(false)
      expect(part('paperpic-edit-title').hidden).toBe(true)
      expect(colors().hidden).toBe(false)
      expect(colors().getAttribute('aria-label')).toBe(DEFAULT_LABELS.redact)
      expect(option('redactWhite').textContent).toBe(DEFAULT_LABELS.redactWhite)
      expect(pressed('redactBlack')).toBe('true')

      bar.update({
        ...state,
        redaction: { color: 'white' },
      })
      expect(pressed('redactBlack')).toBe('false')
      expect(pressed('redactWhite')).toBe('true')

      option('redactBlack').click()
      expect(commands.setRedaction).toHaveBeenCalledWith('black')
    })

    it('shows the corners of Straighten with the paper sizes in place of its name, the one in use pressed', () => {
      const pressed = () => [
        ...panel().querySelectorAll<HTMLElement>('[data-paperpic-control^="paper"][aria-pressed="true"]'),
      ].map(element => element.dataset.paperpicControl)
      const papers = () => option('paperAuto').parentElement!
      bar.setActiveTool(tool('crop'))
      expect(papers().hidden).toBe(true)

      bar.setActiveTool(tool('perspective'))
      expect(part('paperpic-edit-title').hidden).toBe(true)
      expect(papers().hidden).toBe(false)
      expect(papers().getAttribute('role')).toBe('group')
      expect(papers().getAttribute('aria-label')).toBe(DEFAULT_LABELS.paper)
      expect(papers().textContent).toBe('AutoA4LetterCard')
      expect(pressed()).toEqual(['paperAuto'])

      bar.update({
        ...state,
        paper: { size: 'letter' },
      })
      expect(pressed()).toEqual(['paperLetter'])

      option('paperCard').click()
      expect(commands.setPaper).toHaveBeenCalledWith('card')
    })

    it('keeps Done still while the tool has nothing to keep, and describes it with the hint', () => {
      const description = () => document.getElementById(button('confirm').getAttribute('aria-describedby') ?? '')
      bar.setActiveTool(tool('perspective'))
      bar.update({ ...state, canConfirm: false, hint: DEFAULT_LABELS.perspectiveHint })
      expect(disabled('confirm')).toBe(true)
      expect(description()?.textContent).toBe(DEFAULT_LABELS.perspectiveHint)
      button('confirm').click()
      expect(commands.confirmTool).not.toHaveBeenCalled()

      bar.update(state)
      expect(disabled('confirm')).toBe(false)
      expect(description()).toBeNull()
      button('confirm').click()
      expect(commands.confirmTool).toHaveBeenCalledOnce()
    })

    it('shows the finishes of Clean up, named, with the one on display pressed, and its ruler', () => {
      const pressed = (name: string) => option(name).getAttribute('aria-pressed')
      const finishes = () => option('finishOriginal').parentElement!
      bar.setActiveTool(tool('finish'))
      expect(ruler('finishSensitivity').hidden).toBe(false)
      expect(part('paperpic-edit-title').hidden).toBe(true)
      expect(part('paperpic-edit-corners').hidden).toBe(true)
      expect(finishes().hidden).toBe(false)
      expect(finishes().getAttribute('role')).toBe('group')
      expect(finishes().getAttribute('aria-label')).toBe(DEFAULT_LABELS.finish)
      expect(option('finishGray').textContent).toBe(DEFAULT_LABELS.finishGray)
      expect(option('brightness').parentElement!.hidden).toBe(true)

      bar.update({
        ...state,
        finish: { mode: 'mono', sensitivity: 0.7 },
      })
      expect(pressed('finishMono')).toBe('true')
      expect(pressed('finishOriginal')).toBe('false')
      expect((control('finishSensitivity') as HTMLInputElement).value).toBe('70')

      option('finishOriginal').click()
      expect(commands.setFinish).toHaveBeenCalledWith({ mode: 'original' }, true)
    })

    it('keeps the ruler of Clean up still out of black and white', () => {
      const input = control('finishSensitivity') as HTMLInputElement
      bar.setActiveTool(tool('finish'))
      expect(input.disabled).toBe(true)
      bar.update({
        ...state,
        finish: { mode: 'gray', sensitivity: 0.5 },
      })
      expect(input.disabled).toBe(true)
      bar.update({
        ...state,
        finish: { mode: 'mono', sensitivity: 0.5 },
      })
      expect(input.disabled).toBe(false)

      input.value = '30'
      input.dispatchEvent(new Event('input'))
      expect(commands.setFinish).toHaveBeenCalledWith({ sensitivity: 0.3 }, false)
    })

    it('chooses between brightness and contrast in Adjust, starting with brightness', () => {
      const pressed = (name: string) => option(name).getAttribute('aria-pressed')
      bar.setActiveTool(tool('adjust'))
      expect(part('paperpic-edit-options').hidden).toBe(false)
      expect(part('paperpic-edit-title').hidden).toBe(true)
      expect(pressed('brightness')).toBe('true')
      expect(shownRuler().dataset.paperpicControl).toBe('brightness')

      option('contrast').click()
      expect(pressed('contrast')).toBe('true')
      expect(pressed('brightness')).toBe('false')
      expect(shownRuler().dataset.paperpicControl).toBe('contrast')
      shownRuler().value = '-40'
      shownRuler().dispatchEvent(new Event('input'))
      expect(commands.setAdjustment).toHaveBeenCalledWith('contrast', -0.4, false)

      bar.setActiveTool(null)
      bar.setActiveTool(tool('adjust'))
      expect(pressed('brightness')).toBe('true')
    })

    it('moves the focus to the ruler of the open tool', () => {
      bar.setActiveTool(tool('adjust'))
      bar.focusPanel()
      expect(document.activeElement).toBe(shownRuler())
    })

    describe('of Watermark', () => {
      const field = () => control('watermarkText') as HTMLInputElement

      beforeEach(() => {
        bar.setActiveTool(tool('watermark'))
        bar.update({
          ...state,
          watermark: { text: 'Only for the lease' },
        })
      })

      it('shows a named field with the text, and the name of the tool', () => {
        expect(field().hidden).toBe(false)
        expect(field().type).toBe('text')
        expect(field().value).toBe('Only for the lease')
        expect(field().getAttribute('aria-label')).toBe(DEFAULT_LABELS.watermarkText)
        expect(field().placeholder).toBe(DEFAULT_LABELS.watermarkHint)
        // The text sets its own direction, as the watermark does
        expect(field().dir).toBe('auto')
        expect(field().maxLength).toBe(100)
        expect(part('paperpic-edit-title').hidden).toBe(false)
        expect(part('paperpic-edit-title').textContent).toBe(DEFAULT_LABELS.watermark)
        expect(part('paperpic-edit-corners').hidden).toBe(true)
        expect(ruler('brightness').hidden).toBe(true)

        bar.setActiveTool(tool('adjust'))
        expect(field().hidden).toBe(true)
      })

      it('reports each change of the text', () => {
        field().value = 'Only for the bank'
        field().dispatchEvent(new Event('input'))
        expect(commands.setWatermark).toHaveBeenCalledWith('Only for the bank')
      })

      it('keeps what the user types, and only takes a text from elsewhere', () => {
        field().value = 'Only for '
        field().setSelectionRange(4, 4)
        bar.update({
          ...state,
          watermark: { text: 'Only for ' },
        })
        expect(field().selectionStart).toBe(4)

        bar.update({
          ...state,
          watermark: { text: 'Copy' },
        })
        expect(field().value).toBe('Copy')
      })

      it('takes the focus with its text selected, so typing replaces it', () => {
        bar.focusPanel()
        expect(document.activeElement).toBe(field())
        expect([field().selectionStart, field().selectionEnd]).toEqual([0, 'Only for the lease'.length])
      })

      it('keeps the keys of the viewer for the text, except Enter and Esc', () => {
        const viewer = vi.fn()
        bar.element.addEventListener('keydown', viewer)
        const press = (init: KeyboardEventInit) => field().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }))
        for (const key of ['+', '0', 'ArrowLeft', 'z']) {
          press({ key, ctrlKey: key === 'z' })
        }
        expect(viewer).not.toHaveBeenCalled()

        // Enter that ends a composition, such as of Japanese text, is part of the typing
        press({ key: 'Enter', isComposing: true })
        expect(viewer).not.toHaveBeenCalled()
        // Safari reports that Enter as not composing, with the key code of a composition
        press({ key: 'Enter', keyCode: 229 })
        expect(viewer).not.toHaveBeenCalled()

        press({ key: 'Enter' })
        press({ key: 'Escape' })
        expect(viewer).toHaveBeenCalledTimes(2)
      })

      it('is disabled while busy', () => {
        bar.update({ ...state, busy: true })
        expect(field().disabled).toBe(true)
      })
    })

    it('moves the focus to the chosen finish while the ruler of Clean up is still', () => {
      bar.setActiveTool(tool('finish'))
      bar.update({
        ...state,
        finish: { mode: 'gray', sensitivity: 0.5 },
      })
      bar.focusPanel()
      expect(document.activeElement).toBe(option('finishGray'))
    })
  })

  describe('cancelling', () => {
    it('cancels at once without changes to lose', () => {
      button('cancel').click()
      expect(commands.cancel).toHaveBeenCalledOnce()
      expect(confirmation().hidden).toBe(true)
    })

    it('asks first with changes to lose, with the focus on keeping them', () => {
      bar.update({ ...state, canApply: true })
      button('cancel').click()
      expect(commands.cancel).not.toHaveBeenCalled()
      expect(confirmation().hidden).toBe(false)
      expect(controls().hidden).toBe(true)
      // A group named by the question, because the rest of the viewer stays usable, as it would not in a dialog
      expect(confirmation().getAttribute('role')).toBe('group')
      expect(document.getElementById(confirmation().getAttribute('aria-labelledby')!)!.textContent).toBe('Discard your changes?')
      expect(document.activeElement).toBe(button('keepEditing'))
    })

    it('goes back to editing with Keep editing, with the focus on Cancel', () => {
      bar.update({ ...state, canApply: true })
      button('cancel').click()
      button('keepEditing').click()
      expect(confirmation().hidden).toBe(true)
      expect(controls().hidden).toBe(false)
      expect(document.activeElement).toBe(button('cancel'))
      expect(commands.cancel).not.toHaveBeenCalled()
    })

    it('goes back to editing with Esc, which does not reach the viewer', () => {
      const reached = vi.fn()
      bar.element.addEventListener('keydown', reached)
      bar.update({ ...state, canApply: true })
      button('cancel').click()
      button('keepEditing').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      expect(confirmation().hidden).toBe(true)
      expect(reached).not.toHaveBeenCalled()
      expect(commands.cancel).not.toHaveBeenCalled()
    })

    it('cancels with Discard', () => {
      bar.update({ ...state, canApply: true })
      button('cancel').click()
      button('discard').click()
      expect(commands.cancel).toHaveBeenCalledOnce()
      expect(confirmation().hidden).toBe(true)
    })

    it('closes the question when the bar hides, without moving the focus', () => {
      bar.update({ ...state, canApply: true })
      button('cancel').click()
      bar.setVisible(false)
      expect(bar.element.hidden).toBe(true)
      expect(confirmation().hidden).toBe(true)
      expect(document.activeElement).toBe(button('keepEditing'))
    })

    it('does nothing while busy', () => {
      bar.update({ ...state, busy: true, canApply: true })
      bar.requestCancel(commands)
      expect(commands.cancel).not.toHaveBeenCalled()
      expect(confirmation().hidden).toBe(true)
    })
  })

  it('moves the focus to a tool, or to the bar', () => {
    bar.focus('flip')
    expect(document.activeElement).toBe(button('flip'))
    bar.focus()
    expect(document.activeElement?.getAttribute('tabindex')).toBe('0')
  })

  it('moves the focus to the bar when tools hides the button of the tool', () => {
    bar.setTools(['flip'])
    bar.focus('crop')
    expect(document.activeElement).not.toBe(button('crop'))
    expect((document.activeElement as HTMLElement).hidden).toBe(false)
    expect(document.activeElement?.getAttribute('tabindex')).toBe('0')
  })

  it('updates its texts and icons', () => {
    bar.setLabels({
      ...DEFAULT_LABELS,
      apply: 'Aplicar',
      discardQuestion: '¿Descartar?',
      brightness: 'Brillo',
    })
    expect(button('apply').getAttribute('aria-label')).toBe('Aplicar')
    expect(button('apply').textContent).toBe('Aplicar')
    expect(confirmation().textContent).toContain('¿Descartar?')
    expect(option('brightness').textContent).toBe('Brillo')

    bar.setIcons({ ...DEFAULT_ICONS, undo: '<svg data-test="undo"></svg>' })
    expect(button('undo').querySelector('[data-test="undo"]')).not.toBeNull()
  })
})
