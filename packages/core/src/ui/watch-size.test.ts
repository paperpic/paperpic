import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchSize } from './watch-size'

describe('watch size', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function stub() {
    const observer = {
      observe: vi.fn(),
      disconnect: vi.fn(),
    }
    let resize = () => {}
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resize = callback
        return observer
      }
    })
    const queries: { target: EventTarget, text: string }[] = []
    vi.stubGlobal('matchMedia', (text: string) => {
      const target = new EventTarget()
      queries.push({ target, text })
      return target
    })
    return {
      observer,
      queries,
      resize: () => resize(),
    }
  }

  it('reports each new size of the element', () => {
    const { observer, resize } = stub()
    const element = document.createElement('div')
    const onChange = vi.fn()
    watchSize(element, onChange)
    expect(observer.observe).toHaveBeenCalledWith(element)
    resize()
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('reports a new density, and then watches for the next one', () => {
    const { queries } = stub()
    const onChange = vi.fn()
    vi.stubGlobal('devicePixelRatio', 1)
    watchSize(document.createElement('div'), onChange)
    vi.stubGlobal('devicePixelRatio', 2)
    queries[0]!.target.dispatchEvent(new Event('change'))
    expect(queries.map(({ text }) => text)).toEqual(['(resolution: 1dppx)', '(resolution: 2dppx)'])
    queries[1]!.target.dispatchEvent(new Event('change'))
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('stops watching both', () => {
    const { observer, queries } = stub()
    const onChange = vi.fn()
    watchSize(document.createElement('div'), onChange)()
    expect(observer.disconnect).toHaveBeenCalledOnce()
    queries[0]!.target.dispatchEvent(new Event('change'))
    expect(onChange).not.toHaveBeenCalled()
  })
})
