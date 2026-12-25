import type { Mock } from 'vitest'
import type { Listener } from '../events'
import type { PaperPicLabels } from '../ui/labels'
import { onTestFinished, vi } from 'vitest'
import { PaperPic } from '../index'
import { finishLoading, flush, stubBrowser } from './browser'
import { stubPipeline } from './pipeline'

export interface OpenViewer {
  container: HTMLElement
  onChange: Mock<Listener<'change'>>
  pic: PaperPic
}

/** Leaves the page with nothing but an empty container. */
export function addContainer(): HTMLElement {
  const container = document.createElement('div')
  document.body.replaceChildren(container)
  return container
}

/**
 * Opens a viewer with a photo, in a stubbed browser and over a stubbed pipeline, and destroys it when the test ends.
 * The functions below find its parts in the page.
 */
export async function openViewer(): Promise<OpenViewer> {
  stubBrowser()
  stubPipeline()
  const container = addContainer()
  const pic = new PaperPic(container, { src: '/receipt.jpg' })
  onTestFinished(() => pic.destroy())
  const onChange = vi.fn()
  pic.on('change', onChange)
  await finishLoading()
  return { container, onChange, pic }
}

/** Applies the edits, and waits until the result is on display. */
export async function applyEdits(pic: PaperPic): Promise<void> {
  const applying = pic.apply()
  await flush()
  await finishLoading()
  await applying
}

/** The part of the viewer that shows the image, and takes its keys. */
export function viewport(): HTMLElement {
  return document.querySelector<HTMLElement>('.paperpic-viewport')!
}

export function toolbar(): HTMLElement {
  return document.querySelector<HTMLElement>('.paperpic-toolbar')!
}

/** The bar of the edit mode. */
export function bar(): HTMLElement {
  return document.querySelector<HTMLElement>('.paperpic-edit-bar')!
}

/** The first button with this accessible name. */
export function button(label: string): HTMLButtonElement {
  return document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
}

/** The button of a tool in the edit bar. The toolbar and the panel of the tool can have a control with the same name. */
export function toolButton(label: string): HTMLButtonElement {
  return document.querySelector<HTMLButtonElement>(`.paperpic-edit-tools [aria-label="${label}"]`)!
}

/** The first control with this name in `data-paperpic-control`, which is the key of its label. */
export function control<Element extends HTMLElement = HTMLButtonElement>(name: keyof PaperPicLabels): Element {
  return document.querySelector<Element>(`[data-paperpic-control="${name}"]`)!
}

export function buttonWithText(text: string): HTMLButtonElement {
  return [
    ...document.querySelectorAll('button'),
  ].find(element => element.textContent === text)!
}

/** The handles of the open tool: its corners, clockwise from the top left one, and then the rest. */
export function handles(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>('.paperpic-handle'),
  ]
}

/** The message on display over the image, or `null`. */
export function message(): string | null {
  return document.querySelector('.paperpic-status-visible')?.textContent ?? null
}

/** What screen readers last heard. */
export function announcement(): string {
  return document.querySelector('.paperpic-announcement')!.textContent
}

/** Presses a key on an element, the viewport by default. */
export function press(key: string, options: KeyboardEventInit = {}, target: Element = viewport()): boolean {
  return target.dispatchEvent(new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  }))
}
