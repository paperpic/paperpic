import { describe, expect, it } from 'vitest'
import { createDescription, createElement, setDisabled } from './dom'

describe('dom', () => {
  it('creates an element with its classes', () => {
    const element = createElement('input', 'one two')
    expect(element.tagName).toBe('INPUT')
    expect([...element.classList]).toEqual(['one', 'two'])
  })

  it('disables a button without taking it out of the keyboard', () => {
    const button = document.createElement('button')
    setDisabled(button, true)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.disabled).toBe(false)
    setDisabled(button, false)
    expect(button.getAttribute('aria-disabled')).toBe('false')
  })

  it('gives each hidden description an id of its own', () => {
    const first = createDescription('hint')
    const second = createDescription('hint')
    expect(first.hidden).toBe(true)
    expect(first.id).toMatch(/^paperpic-hint-\d+$/)
    expect(second.id).not.toBe(first.id)
  })
})
