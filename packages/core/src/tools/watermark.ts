import type { Operation } from '../pipeline/operations'
import type { Tool } from './types'
import { watermarkSetting } from '../pipeline/operations'

/**
 * Repeats a text over the whole image, such as what a copy is for. It is a setting that always runs last, so its
 * button opens a panel with a text field, and Done leaves one edit.
 */
export const watermarkTool: Tool = {
  id: 'watermark',
  actions: [
    {
      id: 'watermark',
      run: context => context.openTool('watermark'),
    },
  ],
}

/** What the field of Watermark shows when it opens: the text in effect, or else the one that the app proposes. */
export function openWatermark(operations: readonly Operation[], proposed: string | undefined): string {
  return watermarkSetting(operations) || (proposed ?? '')
}

/**
 * The edit that leaves the watermark at `text`, or `null` if it already is. Spaces at the ends of the text do not
 * count, so a text of spaces removes the watermark.
 */
export function watermarkEdit(text: string, operations: readonly Operation[]): Operation | null {
  const trimmed = text.trim()
  return trimmed !== watermarkSetting(operations)
    ? { type: 'watermark', text: trimmed }
    : null
}
