import { afterEach, describe, expect, it, vi } from 'vitest'
import { asError, Emitter } from './events'

const SIZE = { width: 4, height: 3 }

describe('emitter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tells only the listeners of the event, until they stop', () => {
    const events = new Emitter()
    const onLoad = vi.fn()
    const onApply = vi.fn()
    const off = events.on('load', onLoad)
    events.on('apply', onApply)
    events.emit('load', SIZE)
    off()
    events.emit('load', SIZE)
    expect(onLoad.mock.calls).toEqual([
      [SIZE],
    ])
    expect(onApply).not.toHaveBeenCalled()
  })

  it('reports a listener that throws, and still tells the others', () => {
    const report = vi.fn()
    vi.stubGlobal('reportError', report)
    const events = new Emitter()
    const error = new Error('app')
    const next = vi.fn()
    events.on('load', () => {
      throw error
    })
    events.on('load', next)
    events.emit('load', SIZE)
    expect(report).toHaveBeenCalledWith(error)
    expect(next).toHaveBeenCalledOnce()
  })

  it('forgets every listener', () => {
    const events = new Emitter()
    const listener = vi.fn()
    events.on('load', listener)
    events.clear()
    events.emit('load', SIZE)
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('asError', () => {
  it('keeps an error, and wraps any other value as its cause', () => {
    const error = new TypeError('no')
    expect(asError(error)).toBe(error)
    expect(asError('no')).toMatchObject({ message: 'no', cause: 'no' })
  })
})
