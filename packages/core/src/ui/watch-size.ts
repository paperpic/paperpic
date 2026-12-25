/**
 * Runs `onChange` when an element changes size, also the first time, or when the screen has another density.
 *
 * @returns The function that stops watching.
 */
export function watchSize(element: HTMLElement, onChange: () => void): () => void {
  const observer = new ResizeObserver(onChange)
  observer.observe(element)

  // A screen of another density changes no size, so the observer misses it when the window moves there. A query only
  // matches the density it names, so each change asks again with the new one
  const densityWatch = new AbortController()
  const watchDensity = (): void => {
    matchMedia(`(resolution: ${globalThis.devicePixelRatio || 1}dppx)`).addEventListener('change', () => {
      onChange()
      watchDensity()
    }, { once: true, signal: densityWatch.signal })
  }
  if (typeof matchMedia === 'function') {
    watchDensity()
  }

  return () => {
    observer.disconnect()
    densityWatch.abort()
  }
}
