import type { Mock } from 'vitest'
import type { PaperPicState } from './index'
import type { ViewPoint } from './state/view'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PaperPic } from './index'
import { ALL_TOOL_IDS } from './tools'
import { DEFAULT_LABELS } from './ui/labels'

const mocks = vi.hoisted(() => ({
  exportImage: vi.fn(),
  findDocument: vi.fn(),
  renderPreview: vi.fn(),
}))

vi.mock('./pipeline/export', async importOriginal => ({
  ...await importOriginal<typeof import('./pipeline/export')>(),
  exportImage: mocks.exportImage,
}))
vi.mock('./pipeline/detection', () => ({ findDocument: mocks.findDocument }))
vi.mock('./pipeline/preview', () => ({ renderPreview: mocks.renderPreview }))

let images: { resolve: () => void }[]
let frames: Map<number, FrameRequestCallback>
const revoke = vi.fn()

/** Runs the frames the viewer asked for, as the browser would before the next paint. */
function runFrames() {
  const pending = [
    ...frames.values(),
  ]
  frames.clear()
  for (const callback of pending) {
    callback(performance.now())
  }
}

async function flush() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve()
  }
}

async function finishLoading() {
  images.at(-1)!.resolve()
  await flush()
}

const releasePreview = vi.fn()

const tint = vi.fn()

function preview() {
  return {
    element: {},
    width: 480,
    height: 200,
    tint,
    release: releasePreview,
  }
}

const exported = {
  blob: new Blob(['x'], { type: 'image/jpeg' }),
  width: 250,
  height: 600,
  type: 'image/jpeg',
}

describe('editing', () => {
  let container: HTMLElement
  let pic: PaperPic
  let onChange: Mock<(state: PaperPicState) => void>

  const button = (label: string) => container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
  const bar = () => container.querySelector<HTMLElement>('.paperpic-edit-bar')!
  const announcement = () => container.querySelector('.paperpic-announcement')!.textContent
  const press = (key: string, options = {}, target: Element = container.querySelector('.paperpic-viewport')!) => target.dispatchEvent(new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  }))

  beforeEach(async () => {
    images = []
    revoke.mockClear()
    mocks.exportImage.mockReset()
    mocks.exportImage.mockResolvedValue(exported)
    mocks.findDocument.mockReset()
    mocks.findDocument.mockResolvedValue(null)
    mocks.renderPreview.mockReset()
    mocks.renderPreview.mockImplementation(async () => preview())

    vi.stubGlobal('Image', class {
      src = ''
      naturalWidth = 600
      naturalHeight = 250
      decode() {
        return new Promise<void>((resolve) => {
          images.push({ resolve })
        })
      }
    })
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    })
    frames = new Map()
    let nextFrame = 1
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(nextFrame, callback)
      return nextFrame++
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    URL.createObjectURL = () => 'blob:fake'
    URL.revokeObjectURL = revoke
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 300 })
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 150 })

    container = document.createElement('div')
    document.body.replaceChildren(container)
    pic = new PaperPic(container, { src: '/receipt.jpg' })
    onChange = vi.fn()
    pic.on('change', onChange)
    await finishLoading()
  })

  afterEach(() => {
    pic.destroy()
    vi.unstubAllGlobals()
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
    const toolbar = () => container.querySelector<HTMLElement>('.paperpic-toolbar')!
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
    const rotateLeft = bar().querySelector<HTMLButtonElement>('[aria-label="Rotate left"]')!
    expect(bar().querySelector('[aria-label="Rotate right"]')).toBeNull()
    expect(container.querySelector<HTMLButtonElement>('.paperpic-toolbar [aria-label="Rotate left"]')!.hidden).toBe(true)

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

  it('applies: emits the image, shows it as the new base and goes back to viewing', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)

    onChange.mockClear()
    const applying = pic.apply()
    expect(pic.getState().busy).toBe(true)
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ busy: true }))
    expect(container.querySelector('.paperpic-status-visible')!.textContent).toBe('Applying changes')

    await flush()
    expect(mocks.exportImage).toHaveBeenCalledOnce()
    expect(mocks.exportImage.mock.calls[0]![0]).toMatchObject({
      width: 600,
      height: 250,
      source: '/receipt.jpg',
      steps: [
        { type: 'rotate', rotation: 90 },
      ],
    })
    await finishLoading()
    await applying

    expect(onApply).toHaveBeenCalledWith(exported)
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      rotation: 0,
      busy: false,
      canUndo: false,
    })
    expect(bar().hidden).toBe(true)
    expect(announcement()).toBe('Changes applied')
  })

  it('keeps the announcement of Apply when a wrapper passes the same options again', async () => {
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    await finishLoading()
    await applying

    // A render passes new arrays and objects with the same contents, and undefined for the options not set
    pic.setOptions({
      src: '/receipt.jpg',
      tools: [...ALL_TOOL_IDS],
      output: undefined,
      labels: undefined,
    })
    expect(announcement()).toBe('Changes applied')

    // Equal contents count, not the same object, so a changed label still reaches the buttons
    pic.setOptions({
      labels: { edit: 'Modify' },
    })
    expect(container.querySelector('[data-paperpic-control="edit"]')!.getAttribute('aria-label')).toBe('Modify')
  })

  it('passes the output options on', async () => {
    pic.setOptions({
      output: { type: 'image/webp', quality: 0.5 },
      maxOutputSize: 1000,
    })
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    expect(mocks.exportImage.mock.calls[0]![0]).toMatchObject({
      output: { type: 'image/webp', quality: 0.5 },
      maxOutputSize: 1000,
    })
    await finishLoading()
    await applying
  })

  it('does not apply without changes', async () => {
    pic.edit()
    await pic.apply()
    expect(mocks.exportImage).not.toHaveBeenCalled()
  })

  it('ignores edits while applying', async () => {
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()

    pic.rotate(1)
    pic.undo()
    pic.cancel()
    expect(pic.getState()).toMatchObject({ mode: 'edit', rotation: 90 })
    expect(button('Undo').getAttribute('aria-disabled')).toBe('true')

    await flush()
    await finishLoading()
    await applying
  })

  it('keeps the edit open and reports the error when applying fails', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)

    await pic.apply()

    expect(onError.mock.calls[0]![0]).toMatchObject({
      phase: 'apply',
      error: { message: 'too large' },
    })
    expect(pic.getState()).toMatchObject({ mode: 'edit', busy: false, canApply: true })
    expect(container.querySelector('.paperpic-status-visible')!.textContent).toBe('The changes could not be applied')

    pic.undo()
    expect(container.querySelector('.paperpic-status-visible')).toBeNull()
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

  it('reports a failure as an Error, also when something threw another value', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue('out of memory')
    pic.edit()
    pic.rotate(1)

    await pic.apply()

    const { error } = onError.mock.calls[0]![0]
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ message: 'out of memory', cause: 'out of memory' })
  })

  it('keeps a failure on screen while it announces other changes, such as the zoom', async () => {
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)
    await pic.apply()

    pic.zoomIn()

    expect(container.querySelector('.paperpic-status-visible')!.textContent).toBe('The changes could not be applied')
    expect(announcement()).toMatch(/^Zoom \d+%$/)
  })

  it('marks only the image busy, so screen readers do not hold back the message about the work', async () => {
    const viewport = container.querySelector<HTMLElement>('.paperpic-viewport')!
    pic.edit()
    pic.rotate(1)

    const applying = pic.apply()
    expect(viewport.getAttribute('aria-busy')).toBe('true')
    expect(container.querySelector('.paperpic')!.hasAttribute('aria-busy')).toBe(false)
    expect(container.querySelector('[aria-busy="true"] [role="status"]')).toBeNull()

    await flush()
    await finishLoading()
    await applying
    expect(viewport.getAttribute('aria-busy')).toBe('false')
  })

  it('applies when an apply listener throws, because the Apply did not fail', async () => {
    const reportError = vi.fn()
    vi.stubGlobal('reportError', reportError)
    const failure = new Error('the upload failed')
    const onError = vi.fn()
    pic.on('error', onError)
    pic.on('apply', () => {
      throw failure
    })
    pic.edit()
    pic.rotate(1)
    onChange.mockClear()

    const applying = pic.apply()
    await flush()
    await finishLoading()
    await applying

    expect(reportError).toHaveBeenCalledWith(failure)
    expect(onError).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'view', busy: false }))
    expect(container.querySelector('.paperpic-status-visible')).toBeNull()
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
      ;[
        ...container.querySelectorAll('button'),
      ].find(element => element.textContent === 'Keep editing')!.click()

      expect(pic.getState()).toMatchObject({ mode: 'edit', rotation: 90 })
      expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(true)
      expect(document.activeElement).toBe(button('Cancel'))
    })

    it('discards when the user confirms, and restores the rotation', () => {
      pic.edit()
      pic.rotate(1)
      button('Cancel').click()
      ;[
        ...container.querySelectorAll('button'),
      ].find(element => element.textContent === 'Discard')!.click()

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

  describe('keeping the history after Apply', () => {
    const discard = () => [
      ...container.querySelectorAll('button'),
    ].find(element => element.textContent === 'Discard')!.click()

    async function applyEdits() {
      const applying = pic.apply()
      await flush()
      await finishLoading()
      await applying
    }

    beforeEach(() => {
      // The result has the size of the export, so the state tells it from the source
      vi.stubGlobal('Image', class {
        src = ''
        naturalWidth = exported.width
        naturalHeight = exported.height
        decode() {
          return new Promise<void>((resolve) => {
            images.push({ resolve })
          })
        }
      })
    })

    it('shows the result, and goes on with the same edits on the next Edit', async () => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      expect(pic.getState()).toMatchObject({
        mode: 'view',
        image: { width: 250, height: 600 },
        rotation: 0,
        canUndo: false,
        canRedo: false,
        canApply: false,
      })

      pic.edit()
      expect(pic.getState()).toMatchObject({
        image: { width: 600, height: 250 },
        rotation: 90,
        canUndo: true,
        canApply: false,
      })
      expect(button('Apply').getAttribute('aria-disabled')).toBe('true')
    })

    it('does not apply again without new changes', async () => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()
      pic.edit()
      await pic.apply()
      expect(mocks.exportImage).toHaveBeenCalledOnce()
    })

    it('undoes past the Apply, and applies the source once every edit is undone', async () => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.edit()
      pic.undo()
      expect(pic.getState()).toMatchObject({
        rotation: 0,
        canUndo: false,
        canRedo: true,
        canApply: true,
      })

      await applyEdits()
      expect(mocks.exportImage).toHaveBeenCalledTimes(2)
      expect(mocks.exportImage.mock.calls[1]![0]).toMatchObject({ width: 600, height: 250, steps: [] })
    })

    it('goes back to the last Apply with Cancel, not to the source, and asks only with new changes', async () => {
      const downloads: unknown[] = []
      pic.on('download', ({ source, preventDefault }) => {
        downloads.push(source)
        preventDefault()
      })
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.edit()
      button('Cancel').click()
      expect(pic.getState().mode).toBe('view')

      pic.edit()
      pic.rotate(1)
      button('Cancel').click()
      expect(pic.getState().mode).toBe('edit')
      discard()
      expect(pic.getState()).toMatchObject({
        mode: 'view',
        image: { width: 250, height: 600 },
        rotation: 0,
      })
      pic.download()
      expect(downloads).toEqual([exported.blob])

      pic.edit()
      expect(pic.getState()).toMatchObject({ rotation: 90, canUndo: true, canApply: false })
    })

    it('keeps the preview for the next Edit, and computes it while viewing without a change', async () => {
      pic.edit()
      pic.setFinish({ mode: 'mono' })
      await flush()
      await applyEdits()
      expect(releasePreview).not.toHaveBeenCalled()
      expect(pic.getState()).toMatchObject({
        image: { width: 250, height: 600 },
        finish: { mode: 'mono' },
      })

      pic.edit()
      expect(pic.getState().image).toEqual({ width: 480, height: 200 })
      pic.setFinish({ mode: 'gray' })
      await flush()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)

      pic.cancel()
      const viewport = container.querySelector('.paperpic-viewport')!
      expect(mocks.renderPreview).toHaveBeenCalledTimes(3)
      expect(viewport.getAttribute('aria-busy')).toBe('false')
      onChange.mockClear()
      await flush()
      expect(onChange).not.toHaveBeenCalled()
      expect(pic.getState()).toMatchObject({
        mode: 'view',
        image: { width: 250, height: 600 },
      })
    })

    it('asks for the preview again on Edit when it failed while viewing', async () => {
      pic.edit()
      pic.setFinish({ mode: 'mono' })
      await flush()
      await applyEdits()
      pic.edit()
      pic.setFinish({ mode: 'gray' })
      await flush()

      const onError = vi.fn()
      pic.on('error', onError)
      mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
      pic.cancel()
      await flush()
      expect(onError).not.toHaveBeenCalled()
      expect(container.querySelector('.paperpic-status-visible')).toBeNull()

      pic.edit()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(4)
    })

    it.each([
      [
        'reload()',
        () => pic.reload(),
      ],
      [
        'a new src',
        () => pic.setOptions({ src: '/invoice.jpg' }),
      ],
    ])('ends the history with %s', async (_, end) => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      end()
      await finishLoading()
      pic.edit()
      expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
    })

    it.each([
      [
        'turning keepHistory off',
        { keepHistory: false },
      ],
      [
        'a read-only viewer',
        { editable: false },
      ],
    ])('ends the history with %s, and keeps the result as the image', async (_, options) => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.setOptions(options)
      pic.setOptions({ editable: true })
      expect(pic.getState().image).toEqual({ width: 250, height: 600 })
      pic.edit()
      expect(pic.getState()).toMatchObject({
        image: { width: 250, height: 600 },
        canUndo: false,
        rotation: 0,
      })
    })

    it('discards an open edit when keepHistory turns off after an Apply', async () => {
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.edit()
      pic.rotate(1)
      pic.setOptions({ keepHistory: false })
      expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
      pic.edit()
      expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
    })

    it('lets a running Apply finish when keepHistory turns off, and ends the history then', async () => {
      const onApply = vi.fn()
      pic.on('apply', onApply)
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.edit()
      pic.rotate(1)
      const applying = pic.apply()
      pic.setOptions({ keepHistory: false })
      expect(pic.getState()).toMatchObject({ mode: 'edit', busy: true })
      await flush()
      await finishLoading()
      await applying
      expect(onApply).toHaveBeenCalledTimes(2)
      pic.edit()
      expect(pic.getState()).toMatchObject({
        image: { width: 250, height: 600 },
        canUndo: false,
        rotation: 0,
      })
    })

    it('keeps the edit open when a running Apply fails after keepHistory turns off, and ends the history with it', async () => {
      const onError = vi.fn()
      pic.on('error', onError)
      pic.edit()
      pic.rotate(1)
      await applyEdits()

      pic.edit()
      pic.rotate(1)
      mocks.exportImage.mockRejectedValueOnce(new Error('No memory'))
      const applying = pic.apply()
      pic.setOptions({ keepHistory: false })
      await flush()
      await applying
      expect(onError).toHaveBeenCalledOnce()
      expect(pic.getState()).toMatchObject({
        mode: 'edit',
        busy: false,
        canApply: true,
      })
      expect(container.querySelector('.paperpic-status-visible')?.textContent).toBe('The changes could not be applied')

      // Another option leaves the edit alone, and Cancel ends the history with it
      pic.setOptions({ alt: 'A receipt' })
      expect(pic.getState().mode).toBe('edit')
      pic.cancel()
      expect(pic.getState()).toMatchObject({
        mode: 'view',
        image: { width: 250, height: 600 },
      })
      pic.edit()
      expect(pic.getState()).toMatchObject({ canUndo: false, rotation: 0 })
    })

    it('opens a tool on the frame only once the pixels on display are those of the edits', async () => {
      pic.edit()
      pic.setFinish({ mode: 'mono' })
      await flush()
      pic.on('error', vi.fn())
      mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
      pic.setFinish({ mode: 'gray' })
      await flush()

      // The preview of the earlier edits stays on display, and a tool would place its area on those pixels
      pic.openTool('redact')
      expect(pic.getState().activeTool).toBeNull()

      pic.undo()
      await flush()
      pic.openTool('redact')
      expect(pic.getState().activeTool).toBe('redact')
    })

    it('renders a preview again after it failed while editing', async () => {
      pic.edit()
      pic.setFinish({ mode: 'mono' })
      await flush()
      await applyEdits()
      pic.edit()
      pic.setFinish({ mode: 'gray' })
      await flush()

      pic.on('error', vi.fn())
      mocks.renderPreview.mockRejectedValueOnce(new Error('No memory'))
      pic.undo()
      await flush()
      const renders = mocks.renderPreview.mock.calls.length
      pic.cancel()
      pic.edit()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(renders + 1)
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
      const keep = [
        ...container.querySelectorAll('button'),
      ].find(element => element.textContent === 'Keep editing')!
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
    container.querySelector('.paperpic-viewport')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('does not take Esc when a custom interface replaces the bar', () => {
    pic.setOptions({ toolbar: false })
    pic.edit()
    pic.rotate(1)
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    container.querySelector('.paperpic-viewport')!.dispatchEvent(event)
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

  it('keeps the result when a wrapper sends the same source again', async () => {
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    await flush()
    await finishLoading()
    await applying
    const count = images.length

    pic.setOptions({ src: '/receipt.jpg', alt: 'Same source' })
    expect(images).toHaveLength(count)
  })

  it('brings back the original with reload', async () => {
    const onLoad = vi.fn()
    pic.on('load', onLoad)
    pic.reload()
    await finishLoading()
    expect(onLoad).toHaveBeenCalledOnce()
  })

  it('ignores a result that arrives after a new source', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ src: '/another.jpg' })
    await flush()
    images[1]?.resolve()
    await finishLoading()
    await applying
    expect(onApply).not.toHaveBeenCalled()
  })

  it('ignores a result that arrives after editing was turned off, which discarded the edit', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ editable: false })
    expect(pic.getState()).toMatchObject({ mode: 'view', busy: false })
    const count = images.length
    await flush()
    await finishLoading()
    await applying

    expect(images).toHaveLength(count + 1)
    expect(onApply).not.toHaveBeenCalled()
    expect(pic.getState()).toMatchObject({
      mode: 'view',
      image: { width: 600, height: 250 },
    })
  })

  it('ignores a failure that arrives after editing was turned off', async () => {
    const onError = vi.fn()
    pic.on('error', onError)
    mocks.exportImage.mockRejectedValue(new Error('too large'))
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.setOptions({ editable: false })
    await applying

    expect(onError).not.toHaveBeenCalled()
    expect(container.querySelector('.paperpic-status-visible')).toBeNull()
  })

  it('ignores a result that arrives after destroy', async () => {
    const onApply = vi.fn()
    pic.on('apply', onApply)
    pic.edit()
    pic.rotate(1)
    const applying = pic.apply()
    pic.destroy()
    await flush()
    await finishLoading()
    await applying
    expect(onApply).not.toHaveBeenCalled()
  })

  describe('with a tool that has its own selection', () => {
    const handles = () => [
      ...container.querySelectorAll('.paperpic-handle'),
    ]
    const crop = () => bar().querySelector<HTMLButtonElement>('[aria-label="Crop"]')!

    beforeEach(() => {
      releasePreview.mockClear()
      pic.edit()
    })

    it('shows the handles and its own controls, and hides the rest', () => {
      crop().click()
      expect(pic.getState().activeTool).toBe('crop')
      // Four corners and four sides
      expect(handles()).toHaveLength(8)
      expect(button('Done').hidden).toBe(false)
      expect(button('Done').parentElement!.hidden).toBe(false)
      expect(button('Apply').parentElement!.hidden).toBe(true)
      expect(onChange).toHaveBeenCalled()
    })

    it('moves the focus to the first corner, and back to the button of the tool', () => {
      crop().focus()
      crop().click()
      expect(document.activeElement).toBe(handles()[0])
      button('Cancel this tool').click()
      expect(document.activeElement).toBe(crop())
    })

    it('leaves no trace when cancelled', () => {
      crop().click()
      button('Cancel this tool').click()
      expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: false, canApply: false })
      expect(handles()).toHaveLength(0)
      expect(mocks.renderPreview).not.toHaveBeenCalled()
    })

    it('adds the crop on confirm, and shows the preview at the size of the result', async () => {
      crop().click()
      button('Done').click()
      expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, canApply: true })
      expect(handles()).toHaveLength(0)
      expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
        {
          type: 'crop',
          rect: {
            x: 0.1,
            y: 0.1,
            width: expect.any(Number),
            height: 0.8,
          },
        },
      ])

      await flush()
      expect(pic.getState().image).toEqual({ width: 480, height: 200 })
    })

    it('fits the preview in the viewer, like any other image', async () => {
      expect(pic.getState().zoom).toBe(0.5)
      crop().click()
      button('Done').click()
      await flush()
      expect(pic.getState()).toMatchObject({ zoom: 0.625, fit: 'image' })

      pic.undo()
      expect(pic.getState()).toMatchObject({ zoom: 0.5, fit: 'image' })
    })

    it('goes back to the image with Undo, without computing anything', async () => {
      crop().click()
      button('Done').click()
      await flush()

      pic.undo()

      expect(mocks.renderPreview).toHaveBeenCalledOnce()
      expect(pic.getState().image).toEqual({ width: 600, height: 250 })
      expect(releasePreview).toHaveBeenCalledOnce()

      pic.redo()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
    })

    it('does not compute the preview again for a rotation after the crop', async () => {
      crop().click()
      button('Done').click()
      await flush()

      pic.rotate(1)
      expect(pic.getState()).toMatchObject({
        rotation: 90,
        image: { width: 480, height: 200 },
      })
      expect(mocks.renderPreview).toHaveBeenCalledOnce()

      pic.undo()
      expect(pic.getState()).toMatchObject({
        rotation: 0,
        image: { width: 480, height: 200 },
      })
      expect(mocks.renderPreview).toHaveBeenCalledOnce()
    })

    it('bakes an earlier rotation into the preview', async () => {
      pic.rotate(1)
      crop().click()
      button('Done').click()
      expect(mocks.renderPreview.mock.calls[0]![1][0]).toEqual({ type: 'rotate', rotation: 90 })
      await flush()
      expect(pic.getState().rotation).toBe(0)
    })

    it('exports all the edits, and makes the result the image when the history ends with Apply', async () => {
      pic.setOptions({ keepHistory: false })
      crop().click()
      button('Done').click()
      await flush()
      pic.rotate(1)
      const applying = pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        expect.objectContaining({ type: 'crop' }),
        { type: 'rotate', rotation: 90 },
      ])
      await finishLoading()
      await applying
      expect(pic.getState()).toMatchObject({
        mode: 'view',
        rotation: 0,
        image: { width: 600, height: 250 },
      })
      expect(releasePreview).toHaveBeenCalled()
    })

    const moveCorner = (key = 'ArrowRight') => handles()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

    it('waits in Straighten until a corner moves, and reports when Done becomes available', () => {
      expect(pic.getState().canConfirm).toBe(false)
      pic.openTool('perspective')
      expect(pic.getState().canConfirm).toBe(false)
      expect(button('Done').getAttribute('aria-disabled')).toBe('true')

      pic.confirmTool()
      expect(pic.getState()).toMatchObject({ activeTool: 'perspective', canUndo: false })
      expect(container.textContent).toContain('Drag each corner to a corner of the document')

      onChange.mockClear()
      moveCorner()
      expect(onChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canConfirm: true }))
      expect(button('Done').getAttribute('aria-disabled')).toBe('false')
      moveCorner()
      expect(onChange).toHaveBeenCalledOnce()

      pic.confirmTool()
      expect(pic.getState()).toMatchObject({ activeTool: null, canConfirm: false, canUndo: true })
    })

    describe('finding the document in Straighten', () => {
      const sheet = [
        { x: 0.2, y: 0.1 },
        { x: 0.7, y: 0.2 },
        { x: 0.8, y: 0.9 },
        { x: 0.1, y: 1 },
      ]
      const found = 'Document found. Check its corners'

      beforeEach(() => {
        mocks.findDocument.mockResolvedValue(sheet)
        // Nothing paints here, so the corners would never end their slide
        vi.stubGlobal('matchMedia', () => ({ matches: false }))
      })

      it('places the corners on it, and makes Done available without a move', async () => {
        pic.openTool('perspective')
        expect(pic.getState().canConfirm).toBe(false)
        onChange.mockClear()
        await flush()

        // At a zoom of 0.5 the image starts at 0, 12.5 of a viewer of 300 by 150
        expect((handles() as HTMLElement[]).map(({ style }) => [style.left, style.top])).toEqual([
          ['60px', '25px'],
          ['210px', '37.5px'],
          ['240px', '125px'],
          ['30px', '137.5px'],
        ])
        expect(pic.getState()).toMatchObject({ canConfirm: true, hint: found })
        expect(button('Done').getAttribute('aria-disabled')).toBe('false')
        expect(button('Done').hasAttribute('aria-describedby')).toBe(false)
        expect(button('Done').parentElement!.textContent).toContain(found)
        expect(announcement()).toBe(found)
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ canConfirm: true, hint: found }))

        pic.confirmTool()
        expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
          expect.objectContaining({ type: 'perspective', quad: sheet }),
        ])
        expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, hint: null })
      })

      it('reports each change once', async () => {
        pic.openTool('perspective')
        onChange.mockClear()
        await flush()
        expect(onChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ canConfirm: true, hint: found }))
      })

      it('leaves no hint behind when the app confirms it at once', async () => {
        pic.on('change', ({ activeTool, canConfirm }) => {
          if (activeTool === 'perspective' && canConfirm) {
            pic.confirmTool()
          }
        })
        pic.openTool('perspective')
        await flush()
        expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true, hint: null })
        pic.openTool('crop')
        expect(pic.getState().hint).toBe(DEFAULT_LABELS.cropHint)
        expect(button('Done').parentElement!.textContent).toContain(DEFAULT_LABELS.cropHint)
      })

      it('says it in the language of new labels', async () => {
        pic.openTool('perspective')
        await flush()
        pic.setOptions({
          labels: { perspectiveFound: 'Documento encontrado' },
        })
        expect(pic.getState().hint).toBe('Documento encontrado')
        expect(button('Done').parentElement!.textContent).toContain('Documento encontrado')
      })

      it('looks at the image with the edits of its shape, and without its tones', async () => {
        pic.rotate(1)
        pic.setAdjustments({ brightness: 0.5 })
        await flush()
        pic.openTool('redact')
        pic.confirmTool()
        await flush()
        expect(mocks.findDocument).not.toHaveBeenCalled()
        pic.openTool('perspective')
        expect(mocks.findDocument).toHaveBeenCalledOnce()
        const [image, steps] = mocks.findDocument.mock.calls[0]!
        expect(image).toMatchObject({ width: 600, height: 250 })
        expect(steps).toEqual([
          { type: 'rotate', rotation: 90 },
        ])
      })

      it('places the corners on the image as the user sees it, turned', async () => {
        pic.rotate(1)
        pic.openTool('perspective')
        await flush()
        pic.confirmTool()
        expect(mocks.renderPreview.mock.calls[0]![1]).toEqual([
          { type: 'rotate', rotation: 90 },
          expect.objectContaining({ type: 'perspective', quad: sheet }),
        ])
      })

      it('looks for it each time Straighten opens, and leaves no trace when cancelled', async () => {
        pic.openTool('perspective')
        await flush()
        pic.cancelTool()
        expect(pic.getState()).toMatchObject({ canUndo: false, hint: null, canConfirm: false })
        pic.openTool('perspective')
        expect(pic.getState().canConfirm).toBe(false)
        await flush()
        expect(pic.getState().canConfirm).toBe(true)
        expect(mocks.findDocument).toHaveBeenCalledTimes(2)
      })

      it('ignores a document that arrives once the tool is closed, or the viewer destroyed', async () => {
        pic.openTool('perspective')
        pic.cancelTool()
        onChange.mockClear()
        await flush()
        expect(onChange).not.toHaveBeenCalled()
        expect(announcement()).not.toBe(found)

        pic.openTool('perspective')
        pic.destroy()
        await flush()
        expect(announcement).toThrow()
      })

      it('never looks for it in the other tools', () => {
        for (const id of ['crop', 'redact', 'adjust', 'finish'] as const) {
          pic.openTool(id)
          pic.cancelTool()
        }
        expect(mocks.findDocument).not.toHaveBeenCalled()
      })
    })

    it.each(['crop', 'redact', 'adjust', 'finish'] as const)('never makes Done wait in %s', (id) => {
      pic.openTool(id)
      expect(pic.getState().canConfirm).toBe(true)
    })

    it('gives the result of Straighten the paper size on its panel, over the proportions the consumer knows', async () => {
      pic.setOptions({ aspectRatio: 0.5 })
      pic.openTool('perspective')
      bar().querySelector<HTMLButtonElement>('[data-paperpic-control="paperA4"]')!.click()
      expect(pic.getState().paper).toEqual({ size: 'a4' })
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({
        paper: { size: 'a4' },
      }))
      // A paper size alone says nothing about where the document is
      expect(pic.getState().canConfirm).toBe(false)
      moveCorner()
      pic.confirmTool()

      const [, steps] = mocks.renderPreview.mock.calls[0]!
      expect(steps[0].type).toBe('perspective')
      expect(steps[0].aspectRatio).toBeCloseTo(297 / 210)
    })

    it('starts in the automatic proportions each time Straighten opens', () => {
      pic.openTool('perspective')
      pic.setPaper({ size: 'card' })
      pic.cancelTool()
      expect(pic.getState().paper).toEqual({ size: 'auto' })
      pic.openTool('perspective')
      expect(pic.getState().paper).toEqual({ size: 'auto' })
    })

    it('ignores a paper size out of Straighten or already in use, and rejects one it does not know', () => {
      onChange.mockClear()
      pic.setPaper({ size: 'a4' })
      expect(pic.getState().paper).toEqual({ size: 'auto' })
      pic.openTool('crop')
      onChange.mockClear()
      pic.setPaper({ size: 'a4' })
      pic.cancelTool()
      pic.openTool('perspective')
      onChange.mockClear()
      pic.setPaper({ size: 'auto' })
      pic.setPaper({})
      expect(onChange).not.toHaveBeenCalled()
      expect(() => pic.setPaper({ size: 'a3' as 'a4' })).toThrow(/size must be one of 'auto', 'a4', 'letter', 'card', got a3/)
    })

    it('straightens with the proportions the consumer knows, and exports them', async () => {
      pic.setOptions({ aspectRatio: 0.5 })
      pic.openTool('perspective')
      expect(pic.getState().activeTool).toBe('perspective')
      moveCorner()
      button('Done').click()
      await flush()

      const applying = pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        expect.objectContaining({ type: 'perspective', aspectRatio: 0.5 }),
      ])
      await finishLoading()
      await applying
    })

    it('tells the user how to use the perspective tool', () => {
      pic.openTool('perspective')
      expect(button('Done').parentElement!.textContent).toContain('Drag each corner to a corner of the document')
    })

    it('zooms from its panel, where the corners are placed', () => {
      crop().click()
      const zoom = pic.getState().zoom
      bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom in"]')!.click()
      expect(pic.getState().zoom).toBeGreaterThan(zoom)
      bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom out"]')!.click()
      expect(pic.getState().zoom).toBeCloseTo(zoom)
    })

    it('zooms toward the selected corner, so it stays on screen, and toward the center without one', () => {
      const zoomIn = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tool [aria-label="Zoom in"]')!.click()
      const topLeft = () => (handles()[0] as HTMLElement).style.left
      crop().click()
      const before = topLeft()

      ;(handles()[0] as HTMLElement).click()
      zoomIn()
      expect(topLeft()).toBe(before)

      press('Escape', {}, handles()[0]!)
      pic.fit('image')
      zoomIn()
      expect(topLeft()).not.toBe(before)
    })

    it('ignores other edits while it is open', async () => {
      crop().click()
      pic.rotate(1)
      pic.undo()
      await pic.apply()
      expect(pic.getState()).toMatchObject({ activeTool: 'crop', rotation: 0, canUndo: false })
      expect(mocks.exportImage).not.toHaveBeenCalled()
    })

    it('opens from code a tool that the edit bar does not offer, because tools only chooses its buttons', () => {
      pic.setOptions({
        tools: ['rotate'],
      })
      expect(crop().hidden).toBe(true)
      pic.openTool('crop')
      expect(pic.getState().activeTool).toBe('crop')
    })

    it('cannot open while a preview is on its way', async () => {
      crop().click()
      button('Done').click()
      expect(crop().getAttribute('aria-disabled')).toBe('true')
      pic.openTool('crop')
      expect(pic.getState().activeTool).toBeNull()

      await flush()
      expect(crop().getAttribute('aria-disabled')).toBe('false')
      pic.openTool('crop')
      expect(pic.getState().activeTool).toBe('crop')
    })

    it('closes with Esc, without asking to discard the edit', () => {
      pic.rotate(1)
      crop().click()
      press('Escape', {}, handles()[0]!)
      expect(pic.getState()).toMatchObject({ mode: 'edit', activeTool: null, rotation: 90 })
      expect(container.querySelector('.paperpic-edit-confirmation')!.hasAttribute('hidden')).toBe(true)
    })

    describe('placing a corner without dragging', () => {
      const viewport = () => container.querySelector<HTMLElement>('.paperpic-viewport')!
      const hint = () => button('Done').parentElement!.textContent
      const tap = (x: number, y: number, time: number) => {
        for (const type of ['pointerdown', 'pointerup']) {
          const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
          Object.defineProperties(event, {
            pointerId: { value: 1 },
            pointerType: { value: 'touch' },
            timeStamp: { value: time },
          })
          viewport().dispatchEvent(event)
        }
      }

      beforeEach(() => {
        HTMLElement.prototype.setPointerCapture = vi.fn()
        crop().click()
      })

      it('moves the selected corner to a tap on the image, and the tap does not zoom', () => {
        const before = handles()[0]!.getAttribute('style')
        ;(handles()[0] as HTMLElement).click()
        expect(hint()).toContain('Top left corner: tap where it goes')

        tap(40, 40, 0)
        tap(40, 40, 100)
        expect(handles()[0]!.getAttribute('style')).not.toBe(before)
        expect(handles()[0]!.getAttribute('aria-pressed')).toBe('false')
        expect(announcement()).toMatch(/^Top left corner: \d+, \d+$/)
        expect(hint()).toContain('Drag the corners or the sides')
        expect(pic.getState()).toMatchObject({ activeTool: 'crop', fit: 'image' })
      })

      it('reports the hint in the state, for an interface of its own, and emits change when it changes', () => {
        expect(pic.getState().hint).toBe('Drag the corners or the sides')
        onChange.mockClear()

        ;(handles()[0] as HTMLElement).click()
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hint: 'Top left corner: tap where it goes' }))

        tap(40, 40, 0)
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hint: 'Drag the corners or the sides' }))

        // The close reports the state once, without the hint
        ;(handles()[1] as HTMLElement).click()
        onChange.mockClear()
        button('Cancel this tool').click()
        expect(onChange).toHaveBeenCalledOnce()
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ activeTool: null, hint: null }))
      })

      it('leaves a tap alone when no corner is selected', () => {
        const before = handles().map(handle => handle.getAttribute('style'))
        tap(40, 40, 0)
        expect(handles().map(handle => handle.getAttribute('style'))).toEqual(before)
      })

      it('lets go of the corner with the first Esc, and closes the tool with the second', () => {
        ;(handles()[1] as HTMLElement).click()
        press('Escape', {}, handles()[1]!)
        expect(pic.getState().activeTool).toBe('crop')
        expect(handles()[1]!.getAttribute('aria-pressed')).toBe('false')
        expect(hint()).toContain('Drag the corners or the sides')

        press('Escape', {}, handles()[1]!)
        expect(pic.getState().activeTool).toBeNull()
      })
    })

    it('confirms with Enter on a corner or the viewer', () => {
      crop().click()
      press('Enter', {}, handles()[1]!)
      expect(pic.getState()).toMatchObject({ activeTool: null, canApply: true })
    })

    it('closes when the edit ends', () => {
      crop().click()
      pic.cancel()
      expect(pic.getState()).toMatchObject({ mode: 'view', activeTool: null })
      expect(handles()).toHaveLength(0)
    })

    it('closes when the source changes', () => {
      crop().click()
      pic.setOptions({ src: '/another.jpg' })
      expect(pic.getState().activeTool).toBeNull()
      expect(handles()).toHaveLength(0)
    })

    it('ignores a preview that newer edits have replaced', async () => {
      crop().click()
      button('Done').click()
      pic.undo()
      await flush()
      expect(pic.getState().image).toEqual({ width: 600, height: 250 })
      expect(releasePreview).toHaveBeenCalledOnce()
    })

    it('renders only the latest edits after the preview on its way, and skips the ones between', async () => {
      mocks.renderPreview.mockClear()
      pic.flip()
      pic.setFinish({ mode: 'mono' })
      pic.undo()
      expect(mocks.renderPreview).toHaveBeenCalledOnce()

      await flush()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
      expect(mocks.renderPreview.mock.calls[1]!.slice(1, 3)).toEqual([
        [
          { type: 'flip' },
        ],
        null,
      ])
      // The first one arrived after newer edits
      expect(releasePreview).toHaveBeenCalledOnce()
      expect(pic.getState().image).toEqual({ width: 480, height: 200 })
    })

    it('ignores a preview that arrives after destroy', async () => {
      crop().click()
      button('Done').click()
      pic.destroy()
      await flush()
      expect(releasePreview).toHaveBeenCalledOnce()
    })

    it('reports a preview that fails, and the edit stays open', async () => {
      const onError = vi.fn()
      pic.on('error', onError)
      mocks.renderPreview.mockRejectedValue(new Error('too large'))
      crop().click()
      button('Done').click()
      await flush()
      expect(onError.mock.calls[0]![0]).toMatchObject({
        phase: 'preview',
        error: { message: 'too large' },
      })
      expect(pic.getState()).toMatchObject({ mode: 'edit', canUndo: true })
      // The image on display is not cropped, so another crop would land on the wrong pixels. Undo brings it back
      expect(crop().getAttribute('aria-disabled')).toBe('true')
      // Its own message, because nothing was applied
      expect(container.querySelector('.paperpic-status-visible')!.textContent).toBe('The changes could not be shown')
      pic.undo()
      expect(crop().getAttribute('aria-disabled')).toBe('false')
    })
  })

  describe('cleaning up the document', () => {
    const cleanUp = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tools [aria-label="Clean up"]')!
    const ruler = () => bar().querySelector<HTMLInputElement>('input[aria-label="Sensitivity"]')!
    const finish = (name: string) => bar().querySelector<HTMLButtonElement>(`[data-paperpic-control="${name}"]`)!
    const dot = () => cleanUp().querySelector<HTMLElement>('.paperpic-edit-dot')!
    const move = (value: number, type: 'input' | 'change') => {
      ruler().value = String(value)
      ruler().dispatchEvent(new Event(type, { bubbles: true }))
    }

    beforeEach(() => {
      tint.mockClear()
      releasePreview.mockClear()
      mocks.renderPreview.mockImplementation(async () => ({
        ...preview(),
        width: 600,
        height: 250,
      }))
      pic.edit()
    })

    it('opens a panel in black and white, with a preview, the finishes and a ruler, and no edit yet', () => {
      expect(dot().hidden).toBe(true)

      cleanUp().click()

      expect(pic.getState()).toMatchObject({
        activeTool: 'finish',
        finish: { mode: 'mono', sensitivity: 0.5 },
        canUndo: false,
        canApply: false,
      })
      expect(ruler().closest<HTMLElement>('.paperpic-ruler')!.hidden).toBe(false)
      expect(ruler().value).toBe('50')
      expect(finish('finishMono').getAttribute('aria-pressed')).toBe('true')
      expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.hidden).toBe(true)
      expect(button('Apply').parentElement!.hidden).toBe(true)
      expect(mocks.renderPreview.mock.calls[0]!.slice(1, 3)).toEqual([
        [],
        expect.objectContaining({ sensitivity: 0.5, softness: 0.25 }),
      ])
    })

    it('leaves one edit with Done, which its dot marks for everyone', async () => {
      cleanUp().click()
      await flush()
      button('Done').click()

      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'mono', sensitivity: 0.5 },
        canUndo: true,
        canApply: true,
      })
      expect(dot().hidden).toBe(false)
      expect(document.getElementById(cleanUp().getAttribute('aria-describedby')!)!.textContent).toBe('In use')
      expect(mocks.renderPreview).toHaveBeenCalledOnce()

      pic.undo()
      expect(pic.getState().finish.mode).toBe('original')
      expect(dot().hidden).toBe(true)
      expect(cleanUp().hasAttribute('aria-describedby')).toBe(false)
    })

    it('leaves the image as it was with Cancel', async () => {
      cleanUp().click()
      await flush()
      button('Cancel this tool').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'original' },
        canUndo: false,
      })
      expect(releasePreview).toHaveBeenCalledOnce()
    })

    it('shows the ruler live, and keeps its last value as one edit', async () => {
      cleanUp().click()
      await flush()
      onChange.mockClear()
      tint.mockClear()

      move(60, 'input')
      move(70, 'input')
      // The preview repaints once per frame, with the last value
      expect(tint).not.toHaveBeenCalled()
      runFrames()
      expect(tint).toHaveBeenCalledOnce()
      expect(tint).toHaveBeenLastCalledWith({ type: 'threshold', sensitivity: 0.7, softness: 0.25 })
      expect(pic.getState()).toMatchObject({
        finish: { mode: 'mono', sensitivity: 0.7 },
        canUndo: false,
      })
      expect(onChange).toHaveBeenCalledTimes(2)

      move(70, 'change')
      expect(announcement()).toBe('Sensitivity 70%')
      button('Done').click()
      expect(pic.getState()).toMatchObject({
        finish: { mode: 'mono', sensitivity: 0.7 },
        canUndo: true,
      })
      expect(mocks.renderPreview).toHaveBeenCalledOnce()

      pic.undo()
      expect(pic.getState().finish).toEqual({ mode: 'original', sensitivity: 0.5 })
    })

    it('turns gray, and switches between gray and the original by repainting only', async () => {
      cleanUp().click()
      await flush()
      finish('finishGray').click()
      expect(pic.getState().finish.mode).toBe('gray')
      expect(finish('finishGray').getAttribute('aria-pressed')).toBe('true')
      expect(ruler().disabled).toBe(true)
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
      expect(mocks.renderPreview.mock.calls[1]![2]).toEqual({
        type: 'adjust',
        brightness: 0,
        contrast: 0,
        gray: true,
      })
      await flush()
      tint.mockClear()

      finish('finishOriginal').click()
      runFrames()
      expect(tint).toHaveBeenLastCalledWith({ type: 'adjust', brightness: 0, contrast: 0 })
      finish('finishGray').click()
      runFrames()
      expect(tint).toHaveBeenLastCalledWith({
        type: 'adjust',
        brightness: 0,
        contrast: 0,
        gray: true,
      })
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)

      button('Done').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'gray' },
        canUndo: true,
        canApply: true,
      })
      expect(dot().hidden).toBe(false)
    })

    it('keeps its finish when it opens again, and the original turns it off and keeps the edits after it', async () => {
      pic.setFinish({ mode: 'gray' })
      pic.rotate(1)
      await flush()
      cleanUp().click()
      expect(pic.getState().finish.mode).toBe('gray')

      finish('finishOriginal').click()
      expect(finish('finishOriginal').getAttribute('aria-pressed')).toBe('true')
      expect(pic.getState().finish.mode).toBe('original')

      button('Done').click()
      expect(pic.getState()).toMatchObject({
        finish: { mode: 'original' },
        rotation: 90,
        canUndo: true,
        canApply: true,
      })
    })

    it('keeps the arrow keys of the ruler from panning the image, and lets Enter and Esc close the tool', () => {
      cleanUp().click()
      const onKey = vi.fn()
      container.addEventListener('keydown', onKey)
      ruler().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
      expect(onKey).not.toHaveBeenCalled()

      press('Enter', {}, ruler())
      expect(pic.getState()).toMatchObject({ activeTool: null, canUndo: true })

      cleanUp().click()
      press('Escape', {}, ruler())
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'mono' },
      })
      expect(onKey).toHaveBeenCalledTimes(2)
    })

    it('moves the focus to its ruler, or to its finish in gray, and back to its button', () => {
      cleanUp().focus()
      cleanUp().click()
      expect(document.activeElement).toBe(ruler())
      button('Cancel this tool').click()
      expect(document.activeElement).toBe(cleanUp())

      pic.setFinish({ mode: 'gray' })
      cleanUp().focus()
      cleanUp().click()
      expect(document.activeElement).toBe(finish('finishGray'))
    })

    it('keeps the zoom when it changes', async () => {
      pic.zoomTo(2)
      cleanUp().click()
      await flush()
      expect(pic.getState().zoom).toBe(2)
    })

    it('does not compute anything for a rotation', async () => {
      cleanUp().click()
      await flush()
      button('Done').click()
      pic.rotate(1)
      expect(pic.getState().rotation).toBe(90)
      expect(mocks.renderPreview).toHaveBeenCalledOnce()
    })

    it('uses the softness of the option', () => {
      pic.setOptions({ softness: 0 })
      cleanUp().click()
      expect(mocks.renderPreview.mock.calls[0]![2]).toMatchObject({ softness: 0 })
    })

    it('exports with the finish last, which the result has in its pixels when the history ends with Apply', async () => {
      pic.setOptions({ keepHistory: false })
      cleanUp().click()
      await flush()
      button('Done').click()
      pic.rotate(1)
      const applying = pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        { type: 'rotate', rotation: 90 },
        { type: 'threshold', sensitivity: 0.5, softness: 0.25 },
      ])
      await finishLoading()
      await applying
      expect(pic.getState().finish.mode).toBe('original')
    })

    it('exports gray after brightness and contrast', async () => {
      pic.setAdjustments({ brightness: 0.2 })
      pic.setFinish({ mode: 'gray' })
      void pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        {
          type: 'adjust',
          brightness: 0.2,
          contrast: 0,
          gray: true,
        },
      ])
    })

    it('shows in Crop, so the image keeps its look, but not in Straighten, which needs the edges of the paper', async () => {
      pic.setFinish({ mode: 'mono' })
      await flush()

      pic.openTool('crop')
      expect(pic.getState().activeTool).toBe('crop')
      expect(mocks.renderPreview).toHaveBeenCalledOnce()
      expect(releasePreview).not.toHaveBeenCalled()
      pic.cancelTool()

      pic.openTool('perspective')
      expect(pic.getState().activeTool).toBe('perspective')
      expect(releasePreview).toHaveBeenCalledOnce()

      pic.cancelTool()
      expect(mocks.renderPreview).toHaveBeenCalledTimes(2)
      expect(mocks.renderPreview.mock.calls[1]![2]).toMatchObject({ sensitivity: 0.5 })
    })

    it('shows gray in Straighten, which keeps the edges of the paper', async () => {
      pic.setFinish({ mode: 'gray' })
      await flush()
      pic.openTool('perspective')
      expect(pic.getState().activeTool).toBe('perspective')
      expect(mocks.renderPreview).toHaveBeenCalledOnce()
      expect(releasePreview).not.toHaveBeenCalled()
    })

    it('changes what its open panel shows from setFinish, which confirmTool keeps', () => {
      pic.openTool('finish')
      pic.setFinish({ sensitivity: 0.8 })
      expect(pic.getState()).toMatchObject({
        activeTool: 'finish',
        finish: { mode: 'mono', sensitivity: 0.8 },
        canUndo: false,
      })
      expect(ruler().value).toBe('80')

      pic.setFinish({ mode: 'gray' })
      expect(finish('finishGray').getAttribute('aria-pressed')).toBe('true')

      pic.confirmTool()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'gray', sensitivity: 0.8 },
        canUndo: true,
      })
    })

    it('does nothing outside the edit mode or while another tool is open', () => {
      pic.openTool('crop')
      pic.setFinish({ mode: 'mono' })
      pic.openTool('finish')
      expect(pic.getState()).toMatchObject({
        activeTool: 'crop',
        finish: { mode: 'original' },
      })
      pic.cancel()
      pic.setFinish({ mode: 'mono' })
      pic.openTool('finish')
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        finish: { mode: 'original' },
      })
    })

    it('works from code when it is not one of the chosen tools', () => {
      pic.setOptions({
        tools: ['crop'],
      })
      pic.setFinish({ mode: 'mono' })
      expect(pic.getState().finish.mode).toBe('mono')
      pic.openTool('finish')
      expect(pic.getState().activeTool).toBe('finish')
    })

    it('explains a finish or a sensitivity out of range', () => {
      expect(() => pic.setFinish({ sensitivity: 2 })).toThrow('between 0 and 1')
      expect(() => pic.setFinish({ mode: 'sepia' as never })).toThrow(`mode must be one of 'original', 'gray', 'mono', got sepia`)
      expect(pic.getState().finish.mode).toBe('original')
    })
  })

  describe('adjusting brightness and contrast', () => {
    const adjust = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tools [aria-label="Adjust"]')!
    const option = (name: string) => [
      ...bar().querySelectorAll<HTMLButtonElement>('.paperpic-edit-option'),
    ].find(element => element.textContent === name)!
    const ruler = (name: string) => bar().querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!
    const shown = (name: string) => !ruler(name).closest<HTMLElement>('.paperpic-ruler')!.hidden
    const dot = (element: HTMLElement) => element.querySelector<HTMLElement>('.paperpic-edit-dot')!
    const move = (name: string, value: number, type: 'input' | 'change') => {
      ruler(name).value = String(value)
      ruler(name).dispatchEvent(new Event(type, { bubbles: true }))
    }

    beforeEach(() => {
      tint.mockClear()
      releasePreview.mockClear()
      mocks.renderPreview.mockImplementation(async () => ({
        ...preview(),
        width: 600,
        height: 250,
      }))
      pic.edit()
    })

    it('opens a panel with the ruler of brightness, and a preview it can repaint', () => {
      adjust().click()

      expect(pic.getState()).toMatchObject({
        activeTool: 'adjust',
        adjustments: { brightness: 0, contrast: 0 },
        canUndo: false,
      })
      expect(shown('Brightness')).toBe(true)
      expect(shown('Contrast')).toBe(false)
      expect(option('Brightness').getAttribute('aria-pressed')).toBe('true')
      expect(ruler('Brightness').value).toBe('0')
      expect(mocks.renderPreview.mock.calls[0]!.slice(1, 3)).toEqual([
        [],
        { type: 'adjust', brightness: 0, contrast: 0 },
      ])
    })

    it('chooses which tone its ruler changes', () => {
      adjust().click()
      option('Contrast').click()
      expect(shown('Contrast')).toBe(true)
      expect(shown('Brightness')).toBe(false)
      expect(option('Contrast').getAttribute('aria-pressed')).toBe('true')
      expect(option('Brightness').getAttribute('aria-pressed')).toBe('false')
    })

    it('shows the ruler live, and leaves one edit with both tones on Done', async () => {
      adjust().click()
      await flush()
      onChange.mockClear()
      tint.mockClear()

      move('Brightness', 20, 'input')
      move('Brightness', 30, 'input')
      runFrames()
      expect(tint).toHaveBeenCalledOnce()
      expect(tint).toHaveBeenLastCalledWith({ type: 'adjust', brightness: 0.3, contrast: 0 })
      expect(pic.getState()).toMatchObject({
        adjustments: { brightness: 0.3, contrast: 0 },
        canUndo: false,
      })
      expect(onChange).toHaveBeenCalledTimes(2)
      move('Brightness', 30, 'change')
      expect(announcement()).toBe('Brightness +30')

      option('Contrast').click()
      move('Contrast', -20, 'change')
      expect(announcement()).toBe('Contrast -20')

      button('Done').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        adjustments: { brightness: 0.3, contrast: -0.2 },
        canUndo: true,
        canApply: true,
      })
      expect(dot(adjust()).hidden).toBe(false)
      expect(mocks.renderPreview).toHaveBeenCalledOnce()

      pic.undo()
      expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0 })
      expect(dot(adjust()).hidden).toBe(true)
    })

    it('catches the ruler at 0', () => {
      adjust().click()
      move('Brightness', 2, 'input')
      expect(ruler('Brightness').value).toBe('0')
      expect(pic.getState().adjustments.brightness).toBe(0)
    })

    it('leaves the image as it was with Cancel', async () => {
      adjust().click()
      await flush()
      move('Brightness', 40, 'input')
      button('Cancel this tool').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        adjustments: { brightness: 0, contrast: 0 },
        canUndo: false,
      })
      expect(releasePreview).toHaveBeenCalledOnce()
    })

    it('is no change when the values go back to 0', () => {
      pic.setAdjustments({ brightness: 0.4 })
      pic.setAdjustments({ brightness: 0 })
      expect(pic.getState()).toMatchObject({ canUndo: true, canApply: false })
    })

    it('cannot open in black and white, which leaves its tones out', async () => {
      pic.setAdjustments({ contrast: 0.5 })
      expect(dot(adjust()).hidden).toBe(false)
      pic.setFinish({ mode: 'mono' })

      expect(adjust().getAttribute('aria-disabled')).toBe('true')
      expect(dot(adjust()).hidden).toBe(true)
      adjust().click()
      pic.openTool('adjust')
      expect(pic.getState().activeTool).toBeNull()
      pic.setAdjustments({ brightness: 0.5 })
      expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0.5 })
      await flush()
      expect(mocks.renderPreview.mock.calls.at(-1)![2]).toMatchObject({ type: 'threshold' })

      pic.setFinish({ mode: 'original' })
      expect(adjust().getAttribute('aria-disabled')).toBe('false')
      await flush()
      expect(mocks.renderPreview.mock.calls.at(-1)![2]).toEqual({ type: 'adjust', brightness: 0, contrast: 0.5 })
    })

    it('shows its tones while Crop is open, without computing the preview again', async () => {
      pic.setAdjustments({ brightness: 0.2 })
      await flush()
      pic.openTool('crop')
      pic.cancelTool()
      expect(mocks.renderPreview).toHaveBeenCalledOnce()
    })

    it('closes when the edit ends', () => {
      adjust().click()
      pic.cancel()
      expect(pic.getState().activeTool).toBeNull()
      pic.edit()
      expect(bar().querySelector<HTMLElement>('.paperpic-edit-tool')!.hidden).toBe(true)
    })

    it('exports with the adjustments last, which the result has in its pixels when the history ends with Apply', async () => {
      pic.setOptions({ keepHistory: false })
      pic.setAdjustments({ brightness: 0.1, contrast: 0.2 })
      pic.rotate(1)
      const applying = pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        { type: 'rotate', rotation: 90 },
        { type: 'adjust', brightness: 0.1, contrast: 0.2 },
      ])
      await finishLoading()
      await applying
      expect(pic.getState().adjustments).toEqual({ brightness: 0, contrast: 0 })
    })

    it('does nothing outside the edit mode or while another tool is open, and works without its button', () => {
      pic.openTool('crop')
      pic.setAdjustments({ brightness: 0.5 })
      pic.openTool('adjust')
      expect(pic.getState()).toMatchObject({
        activeTool: 'crop',
        adjustments: { brightness: 0 },
      })
      pic.cancelTool()

      pic.setOptions({
        tools: ['crop'],
      })
      pic.setAdjustments({ brightness: 0.5 })
      expect(pic.getState().adjustments.brightness).toBe(0.5)
      pic.openTool('adjust')
      expect(pic.getState().activeTool).toBe('adjust')
      pic.cancelTool()
      pic.setOptions({ tools: undefined })

      pic.cancel()
      pic.setAdjustments({ brightness: 0.5 })
      expect(pic.getState().adjustments.brightness).toBe(0)
    })

    it('explains a value out of range', () => {
      expect(() => pic.setAdjustments({ contrast: -2 })).toThrow('contrast must be between -1 and 1, got -2')
    })
  })

  describe('flipping', () => {
    const flip = () => bar().querySelector<HTMLButtonElement>('[aria-label="Flip"]')!

    beforeEach(() => {
      releasePreview.mockClear()
      mocks.renderPreview.mockImplementation(async () => ({
        ...preview(),
        width: 600,
        height: 250,
      }))
      pic.edit()
    })

    it('mirrors at once from its button, with a preview of the new pixels', () => {
      flip().click()
      expect(pic.getState()).toMatchObject({ canUndo: true, canApply: true })
      expect(mocks.renderPreview.mock.calls[0]!.slice(1, 3)).toEqual([
        [
          { type: 'flip' },
        ],
        null,
      ])
    })

    it('is no change when it runs twice, and goes back to the image', async () => {
      flip().click()
      await flush()
      flip().click()
      expect(pic.getState()).toMatchObject({ canUndo: true, canApply: false })
      expect(releasePreview).toHaveBeenCalledOnce()
    })

    it('mirrors the image as it is on display, after a turn', async () => {
      pic.rotate(1)
      pic.flip()
      await flush()
      // The preview holds the turn now, so the view matrix has none left
      expect(pic.getState().rotation).toBe(0)
      const applying = pic.apply()
      await flush()
      expect(mocks.exportImage.mock.calls[0]![0].steps).toEqual([
        { type: 'flip' },
        { type: 'rotate', rotation: 270 },
      ])
      await finishLoading()
      await applying
    })

    it('does nothing outside the edit mode or while a tool is open, and works without its button', () => {
      pic.openTool('crop')
      pic.flip()
      expect(pic.getState().canUndo).toBe(false)
      pic.cancelTool()

      pic.setOptions({
        tools: ['crop'],
      })
      expect(flip().hidden).toBe(true)
      pic.flip()
      expect(pic.getState().canUndo).toBe(true)
      pic.setOptions({ tools: undefined })

      pic.cancel()
      onChange.mockClear()
      pic.flip()
      expect(pic.getState().mode).toBe('view')
      expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ canUndo: true }))
    })
  })

  describe('redacting', () => {
    const redact = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tools [aria-label="Redact"]')!
    const color = (name: string) => bar().querySelector<HTMLButtonElement>(`[data-paperpic-control="${name}"]`)!
    const handles = () => [
      ...container.querySelectorAll('.paperpic-handle'),
    ]

    beforeEach(() => {
      releasePreview.mockClear()
      mocks.renderPreview.mockImplementation(async () => ({
        ...preview(),
        width: 600,
        height: 250,
      }))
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
      expect(color('redactBlack').getAttribute('aria-pressed')).toBe('true')
      expect(color('redactBlack').parentElement!.hidden).toBe(false)
      expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.hidden).toBe(true)
      expect(mocks.renderPreview).not.toHaveBeenCalled()
    })

    it('draws the area with a drag, even one that starts on it, and then pans with the next one', () => {
      HTMLElement.prototype.setPointerCapture = vi.fn()
      const viewport = container.querySelector<HTMLElement>('.paperpic-viewport')!
      const area = () => container.querySelector<HTMLElement>('.paperpic-area')!
      const drag = (target: Element, from: ViewPoint, to: ViewPoint) => {
        const send = (type: string, { x, y }: ViewPoint) => {
          const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
          Object.defineProperties(event, {
            pointerId: { value: 1 },
            pointerType: { value: 'mouse' },
          })
          target.dispatchEvent(event)
        }
        send('pointerdown', from)
        send('pointermove', to)
        send('pointerup', to)
      }
      redact().click()
      expect(viewport.classList.contains('paperpic-viewport-drawable')).toBe(true)
      const start = area().style.cssText

      drag(area(), { x: 60, y: 60 }, { x: 120, y: 90 })
      const drawn = area().style.cssText
      expect(drawn).not.toBe(start)
      expect(announcement()).toMatch(/^Area: \d+, \d+$/)
      expect(viewport.classList.contains('paperpic-viewport-drawable')).toBe(false)

      drag(viewport, { x: 10, y: 10 }, { x: 40, y: 40 })
      expect(area().style.cssText).toBe(drawn)

      button('Cancel this tool').click()
      redact().click()
      expect(viewport.classList.contains('paperpic-viewport-drawable')).toBe(true)
    })

    it('leaves one area with Done, which the preview covers over the tones', () => {
      redact().click()
      color('redactWhite').click()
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
      expect(color('redactWhite').getAttribute('aria-pressed')).toBe('true')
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
      expect(mocks.exportImage.mock.calls[0]![0].steps.map(({ type }: { type: string }) => type)).toEqual(['threshold', 'redact'])
    })

    it('rejects a color it does not know, and reports no change for the same one', () => {
      expect(() => pic.setRedaction({ color: 'red' as 'black' })).toThrow(/color must be one of 'black', 'white', got red/)
      onChange.mockClear()
      pic.setRedaction({ color: 'black' })
      pic.setRedaction({})
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('watermarking', () => {
    const watermark = () => bar().querySelector<HTMLButtonElement>('.paperpic-edit-tools [aria-label="Watermark"]')!
    const field = () => bar().querySelector<HTMLInputElement>('[data-paperpic-control="watermarkText"]')!
    const dot = () => watermark().querySelector<HTMLElement>('.paperpic-edit-dot')!
    const type = (text: string) => {
      field().value = text
      field().dispatchEvent(new Event('input', { bubbles: true }))
    }
    let fillText: Mock<(text: string, x: number, y: number) => void>
    /** The texts that the last paint repeated over the image. */
    const painted = () => {
      fillText.mockClear()
      runFrames()
      return new Set(fillText.mock.calls.map(([text]) => text))
    }

    beforeEach(() => {
      // A 2D context that takes any call, and records the text it draws
      fillText = vi.fn()
      const context = new Proxy({
        fillText,
        measureText: (text: string) => ({ width: text.length * 50 }),
      } as Record<string | symbol, unknown>, {
        get: (target, name) => {
          target[name] ??= vi.fn()
          return target[name]
        },
      })
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
      mocks.renderPreview.mockImplementation(async () => ({
        ...preview(),
        width: 600,
        height: 250,
      }))
      pic.edit()
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('opens a panel with an empty field, and no edit yet', () => {
      watermark().click()
      expect(pic.getState()).toMatchObject({
        activeTool: 'watermark',
        watermark: { text: '' },
        canConfirm: true,
        canUndo: false,
      })
      expect(field().hidden).toBe(false)
      expect(field().value).toBe('')
      expect(bar().querySelector<HTMLElement>('.paperpic-edit-title')!.textContent).toBe('Watermark')
      expect(mocks.renderPreview).not.toHaveBeenCalled()
    })

    it('proposes the text of the option, selected, but adds nothing by itself', () => {
      pic.setOptions({ watermark: 'Only for the lease' })
      expect(pic.getState().watermark.text).toBe('')
      expect(painted().size).toBe(0)

      container.querySelector<HTMLElement>('.paperpic-viewport')!.focus()
      watermark().click()
      expect(field().value).toBe('Only for the lease')
      expect(document.activeElement).toBe(field())
      expect([field().selectionStart, field().selectionEnd]).toEqual([0, 18])
      expect(pic.getState().watermark.text).toBe('Only for the lease')
    })

    it('repeats the text over the image as the user types, and leaves one edit on Done', () => {
      watermark().click()
      onChange.mockClear()
      type('Only for ')
      type('Only for the bank ')
      expect(pic.getState()).toMatchObject({
        watermark: { text: 'Only for the bank ' },
        canUndo: false,
      })
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(painted()).toEqual(new Set(['Only for the bank']))

      button('Done').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        watermark: { text: 'Only for the bank' },
        canUndo: true,
        canApply: true,
      })
      expect(dot().hidden).toBe(false)
      expect(painted()).toEqual(new Set(['Only for the bank']))
      // The text needs no other pixels
      expect(mocks.renderPreview).not.toHaveBeenCalled()

      pic.undo()
      expect(pic.getState()).toMatchObject({
        watermark: { text: '' },
        canApply: false,
      })
      expect(dot().hidden).toBe(true)
      expect(painted().size).toBe(0)
    })

    it('leaves the image as it was with Cancel', () => {
      watermark().click()
      type('Copy')
      button('Cancel this tool').click()
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        watermark: { text: '' },
        canUndo: false,
      })
      expect(painted().size).toBe(0)
    })

    it('leaves no edit when the text does not change, and removes the watermark with an empty field', () => {
      pic.setWatermark({ text: 'Copy' })
      pic.openTool('watermark')
      type('Copy  ')
      pic.confirmTool()
      pic.undo()
      expect(pic.getState()).toMatchObject({
        watermark: { text: '' },
        canUndo: false,
      })
      pic.redo()

      pic.openTool('watermark')
      type('   ')
      pic.confirmTool()
      expect(pic.getState()).toMatchObject({
        watermark: { text: '' },
        canApply: false,
      })
    })

    it('types the keys of the viewer into the field, and closes with Enter or Esc', () => {
      watermark().click()
      const zoom = pic.getState().zoom
      press('+', {}, field())
      press('z', { ctrlKey: true }, field())
      expect(pic.getState().zoom).toBe(zoom)

      type('Copy')
      press('Enter', {}, field())
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        watermark: { text: 'Copy' },
      })

      watermark().click()
      type('Draft')
      press('Escape', {}, field())
      expect(pic.getState()).toMatchObject({
        activeTool: null,
        watermark: { text: 'Copy' },
      })
    })

    it('sets the text from code, or changes the field while the tool is open', () => {
      pic.setWatermark({ text: '  Only for the lease ' })
      expect(pic.getState()).toMatchObject({
        watermark: { text: 'Only for the lease' },
        canUndo: true,
      })

      pic.openTool('watermark')
      pic.setWatermark({ text: 'Only for the bank' })
      expect(field().value).toBe('Only for the bank')
      expect(pic.getState()).toMatchObject({
        watermark: { text: 'Only for the bank' },
        activeTool: 'watermark',
      })
      pic.confirmTool()

      pic.setWatermark({ text: '' })
      expect(pic.getState().watermark.text).toBe('')
      expect(() => pic.setWatermark({
        text: 'a'.repeat(101),
      })).toThrow(RangeError)
    })

    it('does nothing from code outside the edit mode, or while another tool is open', () => {
      pic.openTool('adjust')
      pic.setWatermark({ text: 'Copy' })
      pic.cancelTool()
      pic.cancel()
      pic.setWatermark({ text: 'Copy' })
      expect(pic.getState().watermark.text).toBe('')
    })

    it('keeps the text before the focus leaves the field, so a page that applies on focus gets it', async () => {
      pic.rotate()
      watermark().click()
      field().focus()
      type('Copy')
      container.addEventListener('focusin', () => pic.apply(), { once: true })
      press('Enter', {}, field())
      await flush()
      await finishLoading()
      expect(mocks.exportImage).toHaveBeenCalledWith(expect.objectContaining({ watermark: 'Copy' }))
    })

    it('does nothing from code while Apply runs', async () => {
      pic.rotate()
      const applying = pic.apply()
      pic.setWatermark({ text: 'Copy' })
      await flush()
      await finishLoading()
      await applying
      pic.edit()
      expect(pic.getState().watermark.text).toBe('')
    })

    it('puts a text from code on one line, as its field shows it', () => {
      pic.setWatermark({ text: 'Only for\nthe lease' })
      expect(pic.getState().watermark.text).toBe('Only for the lease')

      pic.openTool('watermark')
      pic.setWatermark({ text: 'Only for\r\nthe bank' })
      expect(field().value).toBe('Only for the bank')
      expect(pic.getState().watermark.text).toBe('Only for the bank')
    })

    it('shows the image without the text in Crop and Straighten, which change its shape, and with it in Redact', async () => {
      pic.setWatermark({ text: 'Copy' })
      pic.openTool('crop')
      expect(painted().size).toBe(0)
      pic.cancelTool()

      pic.openTool('perspective')
      await flush()
      expect(painted().size).toBe(0)
      pic.cancelTool()

      pic.openTool('redact')
      expect(painted()).toEqual(new Set(['Copy']))
    })

    it('applies the text over the result, which then has it in its pixels', async () => {
      pic.setWatermark({ text: 'Only for the lease' })
      const applying = pic.apply()
      await flush()
      await finishLoading()
      await applying
      expect(mocks.exportImage).toHaveBeenCalledWith(expect.objectContaining({
        steps: [],
        watermark: 'Only for the lease',
      }))
      expect(pic.getState().mode).toBe('view')
      expect(painted().size).toBe(0)

      // The history stays, and Edit goes on with the same text
      pic.edit()
      expect(pic.getState()).toMatchObject({
        watermark: { text: 'Only for the lease' },
        canApply: false,
      })
      pic.setWatermark({ text: 'Only for the bank' })
      expect(pic.getState().canApply).toBe(true)
    })
  })

  it('offers only the chosen tools', () => {
    pic.edit()
    pic.setOptions({ tools: [] })
    expect(bar().querySelector<HTMLButtonElement>('[aria-label="Rotate left"]')!.hidden).toBe(true)
    pic.setOptions({ tools: undefined })
    expect(bar().querySelector<HTMLButtonElement>('[aria-label="Rotate left"]')!.hidden).toBe(false)
  })

  describe('downloading', () => {
    let saves: { download: string, href: string }[]

    const toolbarButton = (label: string) => container.querySelector<HTMLButtonElement>(`.paperpic-toolbar [aria-label="${label}"]`)!

    async function applyRotation() {
      pic.edit()
      pic.rotate(1)
      const applying = pic.apply()
      await flush()
      await finishLoading()
      await applying
    }

    beforeEach(() => {
      saves = []
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        saves.push({
          href: this.getAttribute('href')!,
          download: this.download,
        })
      })
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('has no button unless it is chosen', () => {
      expect(toolbarButton('Download').hidden).toBe(true)
      pic.setOptions({ download: true })
      expect(toolbarButton('Download').hidden).toBe(false)
    })

    it('hides the button while editing, because the edits are not applied yet', () => {
      pic.setOptions({ download: true })
      pic.edit()
      expect(toolbarButton('Download').hidden).toBe(true)
      pic.download()
      expect(saves).toEqual([])
    })

    it('saves the source as it is, under its own name', () => {
      pic.setOptions({ download: true })
      toolbarButton('Download').click()
      expect(saves).toEqual([
        { href: '/receipt.jpg', download: 'receipt.jpg' },
      ])
    })

    it('saves the result of the last Apply, with the extension of its format', async () => {
      mocks.exportImage.mockResolvedValue({
        ...exported,
        blob: new Blob(['x'], { type: 'image/png' }),
        type: 'image/png',
      })
      await applyRotation()
      pic.download()
      expect(saves).toEqual([
        { href: 'blob:fake', download: 'receipt.png' },
      ])
    })

    it('uses the chosen name', () => {
      pic.setOptions({ filename: 'invoice-42' })
      pic.download()
      expect(saves[0]!.download).toBe('invoice-42.jpg')
    })

    it('reports the download first, and lets the consumer save it another way', () => {
      const onDownload = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
      pic.on('download', onDownload)
      pic.download()
      expect(onDownload).toHaveBeenCalledWith(expect.objectContaining({ source: '/receipt.jpg', filename: 'receipt.jpg' }))
      expect(saves).toEqual([])
    })

    it('frees the address of a saved result when the image changes or the viewer goes away', async () => {
      await applyRotation()
      pic.download()
      revoke.mockClear()
      pic.reload()
      expect(revoke).toHaveBeenCalledWith('blob:fake')

      await finishLoading()
      await applyRotation()
      pic.download()
      revoke.mockClear()
      pic.destroy()
      expect(revoke).toHaveBeenCalledWith('blob:fake')
    })
  })

  it('keeps the menu of the browser away from the image', () => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    container.querySelector('.paperpic-canvas')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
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
      expect(bar().querySelector('[data-paperpic-control="rotateLeft"] [data-icon="turn"]')).not.toBeNull()
      expect(container.querySelector('.paperpic-toolbar [data-icon="turn"]')).toBeNull()

      pic.setOptions({
        icons: { apply: '' },
      })
      expect(apply.querySelector('.paperpic-icon')).toBeNull()
      expect(apply.textContent).toBe('Apply')
    })
  })
})
