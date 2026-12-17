import { describe, expect, it, vi } from 'vitest'
import { layoutWatermark } from '../processing/watermark'
import { assertWatermarkText, drawWatermark, singleLine, visibleWatermark, WATERMARK_MAX_LENGTH } from './watermark'

/** A context that measures each letter as half the height of the font, and records what it draws. */
function recordingContext() {
  const context = {
    font: '',
    direction: 'inherit' as CanvasDirection,
    fillStyle: '',
    textAlign: 'start' as CanvasTextAlign,
    textBaseline: 'alphabetic' as CanvasTextBaseline,
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(context.font)![1])
      return { width: text.length * size / 2 } as TextMetrics
    }),
  }
  return context
}

describe('drawWatermark', () => {
  it('repeats the text along the layout, in half transparent gray', () => {
    const context = recordingContext()
    drawWatermark(context, { width: 1200, height: 800 }, 'Only for the lease')
    const layout = layoutWatermark({ width: 1200, height: 800 }, 'Only for the lease'.length / 2)

    expect(context.save).toHaveBeenCalledBefore(context.translate)
    expect(context.translate).toHaveBeenCalledWith(600, 400)
    expect(context.rotate).toHaveBeenCalledWith(layout.angle)
    expect(context.fillText).toHaveBeenCalledTimes(layout.positions.length)
    expect(context.fillText).toHaveBeenCalledWith('Only for the lease', layout.positions[0]!.x, layout.positions[0]!.y)
    expect(context.font).toBe(`bold ${layout.fontSize}px sans-serif`)
    expect(context.fillStyle).toBe('rgb(128 128 128 / 50%)')
    expect([context.textAlign, context.textBaseline]).toEqual(['center', 'middle'])
    expect(context.restore).toHaveBeenCalledOnce()
  })

  it('leaves out the spaces at the ends, and draws nothing for a text of spaces', () => {
    const context = recordingContext()
    drawWatermark(context, { width: 100, height: 100 }, '  Copy  ')
    expect(context.fillText.mock.calls.every(([text]) => text === 'Copy')).toBe(true)

    const empty = recordingContext()
    drawWatermark(empty, { width: 100, height: 100 }, '   ')
    expect(empty.save).not.toHaveBeenCalled()
    expect(empty.fillText).not.toHaveBeenCalled()
  })

  it('takes the direction from the first strong character of the text, not from the page', () => {
    const direction = (text: string) => {
      const context = recordingContext()
      drawWatermark(context, { width: 100, height: 100 }, text)
      return context.direction
    }
    expect(direction('Hi!')).toBe('ltr')
    expect(direction('!שלום')).toBe('rtl')
    expect(direction('5 شارع النيل')).toBe('rtl')
    expect(direction('123')).toBe('ltr')
    // The marks of direction do not show, and count as strong
    expect(direction('\u200FHi!')).toBe('rtl')
    expect(direction('\u061CHi!')).toBe('rtl')
    expect(direction('\u200E!שלום')).toBe('ltr')
  })
})

describe('the text of a watermark', () => {
  it('goes on one line, with a space for each line break', () => {
    expect(singleLine('Only\nfor the\r\nlease\r')).toBe('Only for the lease ')
    expect(singleLine('Only for the lease')).toBe('Only for the lease')
  })

  it('shows nothing when nothing in it shows, such as zero-width spaces', () => {
    expect(visibleWatermark('  Copy ')).toBe('Copy')
    expect(visibleWatermark('\u200B\u200B')).toBe('')
    expect(visibleWatermark(' \u2060\t')).toBe('')
    // An accent alone measures no width, so no repeat would show
    expect(visibleWatermark('\u0301\u0308')).toBe('')
    expect(visibleWatermark('e\u0301')).toBe('e\u0301')
    expect(visibleWatermark('\u200BCopy')).toBe('\u200BCopy')
  })
})

describe('assertWatermarkText', () => {
  it('accepts a text up to the limit, empty included', () => {
    expect(() => assertWatermarkText('watermark', '')).not.toThrow()
    expect(() => assertWatermarkText('watermark', 'a'.repeat(WATERMARK_MAX_LENGTH))).not.toThrow()
  })

  it('rejects a longer text, or one that is not a text, naming it', () => {
    expect(() => assertWatermarkText('watermark', 'a'.repeat(WATERMARK_MAX_LENGTH + 1)))
      .toThrow(new RangeError('watermark must be a text of up to 100 characters, got 101 characters'))
    expect(() => assertWatermarkText('text', 42)).toThrow(new RangeError('text must be a text of up to 100 characters, got 42'))
  })
})
