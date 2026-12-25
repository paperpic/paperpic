import type { ExportedImage } from '../pipeline/export'
import type { Preview } from '../pipeline/preview'
import type { Size } from '../processing/types'
import { vi } from 'vitest'
import { findDocument } from '../pipeline/detection'
import { exportImage } from '../pipeline/export'
import { renderPreview } from '../pipeline/preview'

/**
 * The parts of the pipeline that read pixels, which happy-dom lacks. Vitest only hoists a `vi.mock()` in the file that
 * holds it, so each test file mocks `pipeline/detection`, `pipeline/export` and `pipeline/preview` with `{ spy: true }`.
 */
export const mocks = {
  exportImage: vi.mocked(exportImage),
  findDocument: vi.mocked(findDocument),
  renderPreview: vi.mocked(renderPreview),
}

/** The result of Apply, whose size the state tells from the one of the photo. */
export const exported: ExportedImage = {
  blob: new Blob(['x'], { type: 'image/jpeg' }),
  width: 250,
  height: 600,
  type: 'image/jpeg',
}

/** The `tint()` of every preview. */
export const tint = vi.fn<NonNullable<Preview['tint']>>()
/** The `release()` of every preview. */
export const releasePreview = vi.fn<Preview['release']>()

/** A preview of that size, by default one that the state tells from the photo. */
export function preview({ width, height }: Size = { width: 480, height: 200 }): Preview {
  return {
    element: document.createElement('canvas'),
    width,
    height,
    tint,
    release: releasePreview,
  }
}

/** Makes every export and every preview work, and the search find no document. */
export function stubPipeline(): void {
  tint.mockClear()
  releasePreview.mockClear()
  mocks.exportImage.mockReset().mockResolvedValue(exported)
  mocks.findDocument.mockReset().mockResolvedValue(null)
  mocks.renderPreview.mockReset().mockImplementation(async () => preview())
}
