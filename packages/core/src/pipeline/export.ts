import type { PixelBuffer } from '../processing/types'
import type { PipelineStep } from './steps'
import { nextPaint } from './next-paint'
import { pixelsToCanvas, readPixels, releaseCanvas } from './pixels'
import { planRead } from './read-plan'
import { drawWatermark } from './watermark'

/**
 * The format of the image that editing produces.
 *
 * @see https://paperpic.dev/reference/options#output
 */
export interface PaperPicOutput {
  /** From 0 to 1, for JPEG and WebP. */
  quality?: number
  /** `image/jpeg`, `image/png` or `image/webp`. By default, the format of the source. */
  type?: string
}

/**
 * The image that editing produces, which the `apply` event carries.
 *
 * @see https://paperpic.dev/reference/events#apply
 */
export interface ExportedImage {
  /** The edited image, ready to upload. */
  blob: Blob
  /** In pixels. */
  height: number
  /** The format of `blob`. A browser that cannot encode the requested one gives PNG. */
  type: string
  /** In pixels. */
  width: number
}

export interface ExportRequest {
  height: number
  image: CanvasImageSource
  /** The longest side of the result, in pixels. */
  maxOutputSize?: number
  output?: PaperPicOutput
  /** Runs the steps. It takes over the buffer it receives. */
  run: (source: PixelBuffer, steps: readonly PipelineStep[]) => Promise<PixelBuffer>
  source: string | Blob | undefined
  steps: readonly PipelineStep[]
  /** The text that the watermark repeats over the result, after every step, or an empty string for none. */
  watermark?: string
  width: number
}

/** The formats that editing can produce. */
export const ENCODABLE: ReadonlySet<string> = new Set(['image/jpeg', 'image/png', 'image/webp'])
const EXTENSIONS: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}
const DEFAULT_TYPE = 'image/png'
const DEFAULT_QUALITY = 0.92

/** The format of a JPEG, PNG or WebP image, from the extension in its URL. */
export function typeFromUrl(url: string): string | undefined {
  return EXTENSIONS[url.split(/[?#]/)[0]!.split('.').pop()!.toLowerCase()]
}

/**
 * Chooses the output format: the one requested, or PNG for a cleaned document, whose sharp edges JPEG would damage,
 * or the one of the source, or PNG.
 */
export function resolveOutputType(source: string | Blob | undefined, output: PaperPicOutput = {}, cleaned = false): string {
  const sourceType = typeof source === 'string'
    ? typeFromUrl(source)
    : source?.type
  const type = output.type ?? (cleaned ? DEFAULT_TYPE : sourceType)
  return type && ENCODABLE.has(type)
    ? type
    : DEFAULT_TYPE
}

/** Encodes the pixels, with the watermark drawn over them, since only a canvas can draw text. */
function encode(pixels: PixelBuffer, watermark: string, type: string, quality: number): Promise<Blob> {
  const canvas = pixelsToCanvas(pixels)
  const context = watermark && canvas.getContext('2d')
  if (context) {
    drawWatermark(context, pixels, watermark)
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      releaseCanvas(canvas)
      if (blob) {
        resolve(blob)
      }
      else {
        reject(new Error(`The browser could not save an image of ${pixels.width}×${pixels.height}. Set maxOutputSize to a smaller value.`))
      }
    }, type, quality)
  })
}

/** Reads the image at full resolution, applies the edits and encodes the result. */
export async function exportImage(request: ExportRequest): Promise<ExportedImage> {
  const plan = planRead(request, request.steps, { maxSide: request.maxOutputSize })
  await nextPaint()
  const pixels = readPixels(request.image, plan)
  const result = plan.steps.length > 0
    ? await request.run(pixels, plan.steps)
    : pixels
  const blob = await encode(result, request.watermark ?? '', resolveOutputType(request.source, request.output, request.steps.some(({ type }) => type === 'threshold')), request.output?.quality ?? DEFAULT_QUALITY)
  return {
    blob,
    width: result.width,
    height: result.height,
    type: blob.type,
  }
}
