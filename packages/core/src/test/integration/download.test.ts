import type { PaperPic } from '../../index'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { finishLoading, revoke } from '../browser'
import { exported, mocks } from '../pipeline'
import { applyEdits, button, openViewer } from '../viewer'

vi.mock('../../pipeline/detection', { spy: true })
vi.mock('../../pipeline/export', { spy: true })
vi.mock('../../pipeline/preview', { spy: true })

describe('downloading', () => {
  let pic: PaperPic
  let saves: { download: string, href: string }[]

  async function applyRotation() {
    pic.edit()
    pic.rotate(1)
    await applyEdits(pic)
  }

  beforeEach(async () => {
    ({ pic } = await openViewer())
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
    expect(button('Download').hidden).toBe(true)
    pic.setOptions({ download: true })
    expect(button('Download').hidden).toBe(false)
  })

  it('hides the button while editing, because the edits are not applied yet', () => {
    pic.setOptions({ download: true })
    pic.edit()
    expect(button('Download').hidden).toBe(true)
    pic.download()
    expect(saves).toEqual([])
  })

  it('saves the source as it is, under its own name', () => {
    pic.setOptions({ download: true })
    button('Download').click()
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
