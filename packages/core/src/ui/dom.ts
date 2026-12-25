export function createElement<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag)
  element.className = className
  return element
}

/** Allows a button or not. It keeps the keyboard focus, which the `disabled` attribute would take away. */
export function setDisabled(button: HTMLButtonElement, disabled: boolean): void {
  button.setAttribute('aria-disabled', String(disabled))
}

/** Numbers the elements that others refer to by id, so each viewer of a page has ids of its own. */
let ids = 0

/** Gives an element an id that no other viewer of the page has. */
export function identify(element: HTMLElement, name: string): void {
  element.id = `paperpic-${name}-${++ids}`
}

/** A text that does not show, which describes a control to screen readers through its id. */
export function createDescription(name: string): HTMLElement {
  const element = document.createElement('span')
  identify(element, name)
  element.hidden = true
  return element
}
