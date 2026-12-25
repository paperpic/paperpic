import type { Size } from '../processing/types'
import { describe, expect, it, vi } from 'vitest'
import { ViewController } from './view-controller'

const VIEWPORT = { width: 400, height: 300 }
const IMAGE = { width: 800, height: 400 }

function create(image: Size | null = IMAGE, viewport = VIEWPORT) {
  const changed = vi.fn()
  const view = new ViewController({
    image: () => image,
    sideMargin: () => 10,
    changed,
  })
  view.viewport = viewport
  view.adapt()
  return { view, changed }
}

describe('view controller', () => {
  it('fits a new image without reporting it', () => {
    const { view, changed } = create()
    expect(view.current).toMatchObject({ zoom: 0.5, fit: 'image' })
    expect(changed).not.toHaveBeenCalled()
  })

  it('does nothing without an image or without a size', () => {
    for (const { view, changed } of [
      create(null),
      create(IMAGE, { width: 0, height: 0 }),
    ]) {
      view.fit('width')
      view.turn(1)
      view.zoomTo(2)
      expect(view.pan(10, 10)).toBe(false)
      expect(view.ready).toBe(false)
      expect(view.canPan()).toBe(false)
      expect(view.canZoom()).toEqual({ canZoomIn: false, canZoomOut: false })
      expect(changed).not.toHaveBeenCalled()
    }
  })

  it('tells a new zoom from a move, and says nothing when the view stays', () => {
    const { view, changed } = create()
    view.fit('image')
    expect(changed).not.toHaveBeenCalled()
    view.zoomTo(1)
    expect(changed).toHaveBeenLastCalledWith(true)
    expect(view.pan(20, 0)).toBe(true)
    expect(changed).toHaveBeenLastCalledWith(false)
  })

  it('pans up to the edge of the image plus the side margin', () => {
    const { view } = create()
    view.zoomTo(1)
    view.pan(1000, 0)
    expect(view.current.panX).toBe(210)
    expect(view.pan(1, 0)).toBe(false)
  })

  it('goes between the fit and 100%, or 200% when the fit is 100%', () => {
    const { view } = create()
    view.toggleZoom({ x: 0, y: 0 })
    expect(view.current.zoom).toBe(1)
    view.toggleZoom({ x: 0, y: 0 })
    expect(view.current).toMatchObject({ zoom: 0.5, fit: 'image' })
    const exact = create(VIEWPORT).view
    exact.toggleZoom({ x: 0, y: 0 })
    expect(exact.current.zoom).toBe(2)
  })

  it('stops the zoom at its limits', () => {
    const { view } = create()
    expect(view.canZoom()).toEqual({ canZoomIn: true, canZoomOut: false })
    view.zoomTo(100)
    expect(view.canZoom()).toEqual({ canZoomIn: false, canZoomOut: true })
  })

  it('reports a turn of the user, but not the rotation of the edits', () => {
    const { view, changed } = create()
    view.setRotation(90)
    expect(view.current).toMatchObject({ rotation: 90, zoom: 0.375 })
    expect(view.frameSize()).toEqual({ width: 400, height: 800 })
    expect(changed).not.toHaveBeenCalled()
    view.turn(-1)
    expect(view.current.rotation).toBe(0)
    expect(changed).toHaveBeenCalledWith(true)
  })

  it('clears the rotation also without a size', () => {
    const { view } = create(IMAGE, { width: 0, height: 0 })
    view.reset(90)
    view.setRotation(0)
    expect(view.current.rotation).toBe(90)
    view.clearRotation()
    expect(view.current.rotation).toBe(0)
  })

  it('converts between the frame and the viewport', () => {
    const { view } = create()
    expect(view.frameToViewport({ x: 400, y: 200 })).toEqual({ x: 200, y: 150 })
    expect(view.viewportToFrame({ x: 200, y: 150 })).toEqual({ x: 400, y: 200 })
  })

  it('moves only as far as a point needs to be on screen', () => {
    const { view, changed } = create()
    view.zoomTo(1)
    changed.mockClear()
    view.reveal({ x: 400, y: 200 })
    expect(changed).not.toHaveBeenCalled()
    view.reveal({ x: 700, y: 200 })
    expect(view.frameToViewport({ x: 700, y: 200 }).x).toBe(376)
  })
})
