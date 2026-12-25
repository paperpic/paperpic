import { describe, expect, it } from 'vitest'
import { Shell } from './shell'

describe('shell', () => {
  it('puts the viewer in the page, with the toolbar over the image and the edit bar below', () => {
    const shell = new Shell()
    const container = document.createElement('div')
    const toolbar = document.createElement('div')
    const editBar = document.createElement('div')
    shell.mount(container, toolbar, editBar)
    expect(container.firstElementChild).toBe(shell.root)
    expect(toolbar.previousElementSibling).toBe(shell.viewport)
    expect(shell.root.lastElementChild).toBe(editBar)
    expect([...shell.viewport.children]).toEqual([shell.canvas, shell.overlay, shell.handles])
  })

  it('names the image, or takes it out of the accessibility tree', () => {
    const shell = new Shell()
    shell.describeImage('A receipt')
    expect(shell.canvas.getAttribute('aria-label')).toBe('A receipt')
    shell.describeImage(' ')
    expect(shell.canvas.hasAttribute('role')).toBe(false)
    expect(shell.canvas.getAttribute('aria-hidden')).toBe('true')
  })

  it('keeps the message on screen apart from the announcements', () => {
    const shell = new Shell()
    shell.mount(document.createElement('div'), document.createElement('div'), document.createElement('div'))
    const status = shell.root.querySelector('.paperpic-status')!
    shell.showMessage('Loading')
    shell.announce('Zoom 50%')
    expect(status.textContent).toBe('Loading')
    expect(status.classList.contains('paperpic-status-visible')).toBe(true)
    expect(shell.root.querySelector('.paperpic-announcement')?.textContent).toBe('Zoom 50%')
    shell.showMessage('')
    expect(status.classList.contains('paperpic-status-visible')).toBe(false)
  })

  it('writes the state on the root, for the CSS of the page', () => {
    const shell = new Shell()
    shell.showState({ activeTool: 'crop', mode: 'edit', status: 'ready' })
    expect({ ...shell.root.dataset }).toEqual({ paperpicMode: 'edit', paperpicStatus: 'ready', paperpicTool: 'crop' })
    expect(shell.root.classList.contains('paperpic-editing')).toBe(true)
    shell.showState({ activeTool: null, mode: 'view', status: 'ready' })
    expect(shell.root.dataset.paperpicTool).toBeUndefined()
    expect(shell.root.classList.contains('paperpic-editing')).toBe(false)
  })
})
