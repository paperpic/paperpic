import { describe, expect, it } from 'vitest'
import { assertAspectRatio, assertInRange, assertNumber, assertOneOf } from './validation'

describe('assertInRange', () => {
  it.each([-1, 0, 1, undefined, null])('accepts %s', (value) => {
    expect(() => assertInRange('contrast', value, -1, 1)).not.toThrow()
  })

  it.each([-1.1, 2, Number.NaN])('explains the range for %d', (value) => {
    expect(() => assertInRange('contrast', value, -1, 1)).toThrow(new RangeError(`contrast must be between -1 and 1, got ${value}`))
  })
})

describe('assertNumber', () => {
  it('says what the number must be', () => {
    expect(() => assertNumber('size', 0, value => value > 0, 'positive')).toThrow(new RangeError('size must be positive, got 0'))
  })
})

describe('assertAspectRatio', () => {
  it.each([
    0,
    -1,
    Number.POSITIVE_INFINITY,
    Number.NaN,
  ])('rejects %d', (value) => {
    expect(() => assertAspectRatio(value)).toThrow(RangeError)
  })
})

describe('assertOneOf', () => {
  it('lists the names it accepts', () => {
    expect(() => assertOneOf('color', 'white', ['black', 'white'])).not.toThrow()
    expect(() => assertOneOf('color', undefined, ['black', 'white'])).not.toThrow()
    expect(() => assertOneOf('color', 'red', ['black', 'white'])).toThrow(new RangeError(`color must be one of 'black', 'white', got red`))
  })
})
