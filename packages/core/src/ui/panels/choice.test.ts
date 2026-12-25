import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_LABELS } from '../labels'
import { createChoice } from './choice'

describe('choice', () => {
  const create = (choose = vi.fn()) => createChoice(['black', 'white'], 'redact', {
    black: 'redactBlack',
    white: 'redactWhite',
  }, choose)

  it('is a named group with a button for each name, in order', () => {
    const { element } = create()
    expect(element.getAttribute('role')).toBe('group')
    expect([
      ...element.querySelectorAll('button'),
    ].map(button => button.dataset.paperpicControl)).toEqual(['redactBlack', 'redactWhite'])
  })

  it('takes its texts from the labels', () => {
    const { element, buttons, setLabels } = create()
    setLabels({ ...DEFAULT_LABELS, redact: 'Tapar', redactBlack: 'Negro' })
    expect(element.getAttribute('aria-label')).toBe('Tapar')
    expect(buttons.black.textContent).toBe('Negro')
  })

  it('presses only the chosen button', () => {
    const { buttons, press } = create()
    press('black')
    press('white')
    expect(buttons.black.getAttribute('aria-pressed')).toBe('false')
    expect(buttons.white.getAttribute('aria-pressed')).toBe('true')
  })

  it('reports the name of a click, unless it is disabled', () => {
    const choose = vi.fn()
    const { buttons, setDisabled } = create(choose)
    buttons.white.click()
    setDisabled(true)
    buttons.black.click()
    expect(choose.mock.calls).toEqual([
      ['white'],
    ])
  })
})
