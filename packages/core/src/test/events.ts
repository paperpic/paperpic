/** A pointer event at a point of the page, from the mouse unless `init` says otherwise. */
export function pointer(type: string, x: number, y: number, { timeStamp = 0, ...init }: PointerEventInit & { timeStamp?: number } = {}): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    pointerType: 'mouse',
    ...init,
  })
  // The browser sets it, and no option changes it
  Object.defineProperty(event, 'timeStamp', { value: timeStamp })
  return event
}
