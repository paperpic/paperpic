import type { Operation } from '../pipeline/operations'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exportImage } from '../pipeline/export'
import { toPipelineSteps, watermarkSetting } from '../pipeline/operations'
import { stubCanvas } from '../test/canvas'
import { openWatermark, watermarkEdit, watermarkTool } from './watermark'

const mark = (text: string) => ({ type: 'watermark', text }) as const satisfies Operation
const crop = {
  type: 'crop',
  rect: { x: 0, y: 0, width: 0.5, height: 0.5 },
} as const satisfies Operation

describe('the button of Watermark', () => {
  it('opens the tool', () => {
    const openTool = vi.fn()
    watermarkTool.actions[0]!.run({
      addOperation: vi.fn(),
      openTool,
    })
    expect(openTool).toHaveBeenCalledWith('watermark')
  })
})

describe('the panel of Watermark', () => {
  it('opens with the text in effect, or else with the one the app proposes', () => {
    expect(openWatermark([], undefined)).toBe('')
    expect(openWatermark([], 'Only for the lease')).toBe('Only for the lease')
    expect(openWatermark([
      mark('Only for the bank'),
    ], 'Only for the lease')).toBe('Only for the bank')
    // A watermark removed is none, so the proposal comes back
    expect(openWatermark([
      mark('Only for the bank'),
      mark(''),
    ], 'Only for the lease')).toBe('Only for the lease')
    // The field holds one line
    expect(openWatermark([], 'Only for\nthe lease')).toBe('Only for the lease')
  })

  it('leaves one edit with the text, without the spaces at its ends', () => {
    expect(watermarkEdit('  Only for the lease ', [])).toEqual(mark('Only for the lease'))
    expect(watermarkEdit('Copy', [
      mark('Draft'),
    ])).toEqual(mark('Copy'))
  })

  it('leaves no edit when the text does not change', () => {
    expect(watermarkEdit('Copy ', [
      mark('Copy'),
    ])).toBeNull()
    expect(watermarkEdit('', [])).toBeNull()
    expect(watermarkEdit('   ', [])).toBeNull()
  })

  it('removes the watermark with an empty field, or one of spaces', () => {
    expect(watermarkEdit('', [
      mark('Copy'),
    ])).toEqual(mark(''))
    expect(watermarkEdit('  ', [
      mark('Copy'),
    ])).toEqual(mark(''))
    // Nothing would show, and the dot would still mark it in use
    expect(watermarkEdit('\u200B', [
      mark('Copy'),
    ])).toEqual(mark(''))
  })
})

describe('the watermark in Apply', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('is drawn over the result of every other edit, whenever the user chose it', async () => {
    const { fillText } = stubCanvas()
    HTMLCanvasElement.prototype.toBlob = (done, type) => done(new Blob(['x'], { type }))
    const run = vi.fn(async ({ width, height }) => ({
      data: new Uint8ClampedArray(width * height * 4),
      width,
      height,
    }))
    const operations = [
      mark('Only for the lease'),
      crop,
    ]

    expect(toPipelineSteps(operations)).toEqual([crop])
    await exportImage({
      image: {} as CanvasImageSource,
      width: 400,
      height: 200,
      steps: toPipelineSteps(operations),
      watermark: watermarkSetting(operations),
      run,
      source: '/receipt.jpg',
    })
    expect(fillText).toHaveBeenCalledWith('Only for the lease', expect.any(Number), expect.any(Number))
  })
})
