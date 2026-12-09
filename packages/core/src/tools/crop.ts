import type { Point, Quad } from '../processing/types'
import type { Grip } from './corners'
import type { Tool } from './types'
import { constrainToRectangle, CornerEditor, cornerSession, initialCorners } from './corners'

/** The middle of the side between two corners. */
function middle(from: Point, to: Point): Point {
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
}

/**
 * The grip of a side, which moves that side alone, as a corner of it would that kept the other axis. `index` is the
 * corner that starts the side, clockwise from the top left one, and `vertical` says whether the side runs up and down.
 */
function sideGrip(label: Grip['label'], index: number, vertical: boolean): Grip {
  return {
    label,
    magnifies: true,
    position: corners => middle(corners[index]!, corners[(index + 1) % 4]!),
    move: (corners, point, frame) => {
      const corner = corners[index]!
      const moved = constrainToRectangle(corners, index, vertical
        ? { x: point.x, y: corner.y }
        : { x: corner.x, y: point.y }, frame)
      // The other axis stays as it was, even when the selection is smaller than the constraint allows, as it starts
      // on a very small image
      return moved.map((position, at) => vertical
        ? { x: position.x, y: corners[at]!.y }
        : { x: corners[at]!.x, y: position.y }) as unknown as Quad
    },
  }
}

/** The sides of the rectangle, clockwise from the top one. Each moves its two corners together. */
export const sideGrips: readonly Grip[] = [
  sideGrip('sideTop', 0, false),
  sideGrip('sideRight', 1, true),
  sideGrip('sideBottom', 2, false),
  sideGrip('sideLeft', 3, true),
]

/** Keeps a rectangle of the image, which the user adjusts by its corners or by its sides. */
export const cropTool: Tool = {
  id: 'crop',
  hint: 'cropHint',
  actions: [
    {
      id: 'crop',
      run: context => context.openTool('crop'),
    },
  ],
  activate(host) {
    const frame = host.frameSize()
    // The sides follow the corners in the order of the focus, and their style keeps them under the corners
    const editor = new CornerEditor(host, initialCorners(frame), constrainToRectangle, { over: sideGrips })
    return cornerSession(editor, () => {
      const [topLeft, , bottomRight] = editor.points
      const rect = {
        x: topLeft.x / frame.width,
        y: topLeft.y / frame.height,
        width: (bottomRight.x - topLeft.x) / frame.width,
        height: (bottomRight.y - topLeft.y) / frame.height,
      }
      return rect.width >= 1 && rect.height >= 1
        ? null
        : { type: 'crop', rect }
    })
  },
}
