/** Without a value, there is nothing to check: the caller has a default for it. */
type Optional<Value> = Value | null | undefined

/**
 * Checks a number, where `expected` completes "must be", such as `'a positive number of pixels'`.
 *
 * @throws {RangeError} If `isValid` rejects it.
 */
export function assertNumber(name: string, value: Optional<number>, isValid: (value: number) => boolean, expected: string): void {
  if (value !== undefined && value !== null && !isValid(value)) {
    throw new RangeError(`${name} must be ${expected}, got ${value}`)
  }
}

/** @throws {RangeError} If the value is not between `min` and `max`, both included. */
export function assertInRange(name: string, value: Optional<number>, min: number, max: number): void {
  assertNumber(name, value, number => number >= min && number <= max, `between ${min} and ${max}`)
}

/** @throws {RangeError} If the value is not a width divided by a height. */
export function assertAspectRatio(value: Optional<number>): void {
  assertNumber('aspectRatio', value, ratio => ratio > 0 && Number.isFinite(ratio), 'width divided by height, such as 210 / 297 for A4')
}

/** @throws {RangeError} If the value is not one of `names`. */
export function assertOneOf(name: string, value: string | undefined, names: readonly string[]): void {
  if (value !== undefined && !names.includes(value)) {
    throw new RangeError(`${name} must be one of ${names.map(option => `'${option}'`).join(', ')}, got ${String(value)}`)
  }
}
