import type { PaperPicLabels } from '../labels'
import { createButton } from '../button'
import { createElement, setDisabled } from '../dom'

/** The labels whose value is a text, and not a function that makes one. */
type TextLabel = { [Key in keyof PaperPicLabels]: PaperPicLabels[Key] extends string ? Key : never }[keyof PaperPicLabels]

/** A row of buttons that chooses one of its names, each with a text. */
export interface Choice<Name extends string> {
  buttons: Readonly<Record<Name, HTMLButtonElement>>
  element: HTMLElement
  press: (chosen: Name) => void
  setDisabled: (disabled: boolean) => void
  setLabels: (labels: PaperPicLabels) => void
}

/**
 * @param names The names to choose from, in order.
 * @param group The key of the label that names the row.
 * @param controls The key of the label of each button, which its `data-paperpic-control` also holds.
 */
export function createChoice<Name extends string>(names: readonly Name[], group: TextLabel, controls: Readonly<Record<Name, TextLabel>>, choose: (name: Name) => void): Choice<Name> {
  const element = createElement('div', 'paperpic-edit-options')
  element.setAttribute('role', 'group')
  const buttons = {} as Record<Name, HTMLButtonElement>
  const texts = {} as Record<Name, HTMLElement>
  for (const name of names) {
    buttons[name] = createButton(controls[name], () => choose(name), 'paperpic-button paperpic-edit-option')
    texts[name] = document.createElement('span')
    buttons[name].append(texts[name])
    element.append(buttons[name])
  }
  return {
    element,
    buttons,
    press(chosen) {
      for (const name of names) {
        buttons[name].setAttribute('aria-pressed', String(name === chosen))
      }
    },
    setDisabled(disabled) {
      for (const name of names) {
        setDisabled(buttons[name], disabled)
      }
    },
    setLabels(labels) {
      element.setAttribute('aria-label', labels[group])
      for (const name of names) {
        texts[name].textContent = labels[controls[name]]
      }
    },
  }
}
