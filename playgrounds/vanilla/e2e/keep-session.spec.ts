import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const SAMPLE = '/samples/receipt.jpg'

/** The control of the viewer whose `data-paperpic-control` is `name`. */
const control = (page: Page, name: string) => page.locator(`[data-paperpic-control="${name}"]`)

/** The same control inside the edit bar, where the viewer toolbar has a hidden twin. */
const bar = (page: Page, name: string) => page.locator(`.paperpic-edit-bar [data-paperpic-control="${name}"]`)

/**
 * A checksum of the middle of the canvas. The viewer centres the image and fits
 * it to the width, so this band is the same part of the photo even when the
 * page height changes by the toolbar.
 */
function canvasHash(page: Page, rows = 240) {
  return page.locator('.paperpic-canvas').evaluate((canvas: HTMLCanvasElement, rows) => {
    const top = Math.max(0, Math.floor((canvas.height - rows) / 2))
    const data = canvas.getContext('2d')!.getImageData(0, top, canvas.width, Math.min(rows, canvas.height)).data
    let hash = 2166136261
    for (let i = 0; i < data.length; i += 4) {
      hash = ((hash ^ data[i]!) * 16777619) >>> 0
    }
    return {
      hash,
      width: canvas.width,
      rows: Math.min(rows, canvas.height),
    }
  }, rows)
}

function imageSize(page: Page, url: string) {
  return page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob())
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  }, url)
}

/** Moves one of the Adjust rulers, as dragging it would. */
async function setRuler(page: Page, name: string, value: number) {
  await page.locator(`.paperpic-ruler-input[data-paperpic-control="${name}"]`).evaluate((element, value) => {
    const input = element as HTMLInputElement
    input.value = String(value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}

/** Drags the top left corner of the open tool towards the middle of the viewer. */
async function dragTopLeftCorner(page: Page) {
  const corner = (await control(page, 'cornerTopLeft').boundingBox())!
  const viewer = (await page.locator('.paperpic').boundingBox())!
  const start = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + viewer.width / 5, start.y + viewer.height / 5, { steps: 8 })
  await page.mouse.up()
}

async function applyAndResult(page: Page) {
  // The result of an earlier Apply is still on screen while the next one runs.
  // Wait for the new link, whose blob URL is revoked when the result is replaced.
  const link = page.locator('.result a')
  const previous = await link.count()
    ? await link.getAttribute('href')
    : null
  await bar(page, 'apply').click()
  await page.waitForFunction((old) => {
    const link = document.querySelector<HTMLAnchorElement>('.result a')
    return link !== null && link.getAttribute('href') !== old
  }, previous, { timeout: 30_000 })
  await expect(page.locator('.result')).toContainText('Applied')
  return imageSize(page, (await page.locator('.result a').getAttribute('href'))!)
}

test('keeps a session of destructive edits, so they can be undone or discarded', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  // The result line grows the page, which changes the fit; hide it so both
  // hashes are of the same layout. Its text and link still exist.
  await page.addStyleTag({ content: '.result { display: none !important; }' })
  await page.locator('[name="keepSession"]').check()
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  const source = await imageSize(page, SAMPLE)

  // Round 1: crop, brighten and raise the contrast, turn a quarter, clean up in black and white, then Apply.
  await edit.click()
  await bar(page, 'crop').click()
  await dragTopLeftCorner(page)
  await expect(bar(page, 'confirm')).toHaveAttribute('aria-disabled', 'false')
  await bar(page, 'confirm').click()

  await bar(page, 'adjust').click()
  await setRuler(page, 'brightness', 40)
  await page.locator('button[data-paperpic-control="contrast"]').click()
  await setRuler(page, 'contrast', 70)
  await bar(page, 'confirm').click()

  await bar(page, 'rotateLeft').click()

  await bar(page, 'finish').click()
  await bar(page, 'finishMono').click()
  await bar(page, 'confirm').click()
  const first = await applyAndResult(page)
  expect(first.width * first.height).toBeLessThan(source.width * source.height)

  // The session survived the Apply: Edit is enabled and a history exists to undo.
  await expect(edit).toBeEnabled()
  await edit.click()
  await expect(bar(page, 'undo')).toHaveAttribute('aria-disabled', 'false')

  // Round 2: another quarter turn and the contrast pushed the other way, then Apply again.
  await bar(page, 'rotateLeft').click()
  await bar(page, 'finish').click()
  await bar(page, 'finishOriginal').click()
  await bar(page, 'confirm').click()
  await bar(page, 'adjust').click()
  await page.locator('button[data-paperpic-control="contrast"]').click()
  await setRuler(page, 'contrast', -50)
  await bar(page, 'confirm').click()
  const second = await applyAndResult(page)
  expect(second.width).toBeGreaterThan(0)

  // Round 3: undo the last edit, then discard everything left.
  await expect(edit).toBeEnabled()
  await edit.click()
  await bar(page, 'undo').click()
  await page.evaluate(() => (window as unknown as { paperpic: { cancel: () => void } }).paperpic.cancel())

  // A pixel-identical original, not merely a similar one: compare with a fresh
  // load of the same sample, in the same view.
  await expect(edit).toBeEnabled()
  await page.evaluate(() => (window as unknown as { paperpic: { fit: (fit: string) => void } }).paperpic.fit('width'))
  await page.waitForTimeout(400)
  const restored = await canvasHash(page)

  const reference = await page.context().newPage()
  await reference.goto('/')
  await reference.addStyleTag({ content: '.result { display: none !important; }' })
  await reference.waitForTimeout(1200)
  await reference.evaluate(() => (window as unknown as { paperpic: { fit: (fit: string) => void } }).paperpic.fit('width'))
  await reference.waitForTimeout(400)
  const fresh = await canvasHash(reference)
  await reference.close()

  expect(restored).toEqual(fresh)
})
