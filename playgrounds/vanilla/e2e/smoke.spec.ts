import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const SAMPLE = '/samples/receipt.jpg'
/** A receipt whose bottom right corner is outside the photo, and its real corners, as fractions of the photo. */
const CUT_SAMPLE = '/samples/receipt-cut-corner.jpg'
const CUT_SAMPLE_CORNERS = {
  cornerTopLeft: { x: 0.51, y: 0.02 },
  cornerTopRight: { x: 0.86, y: 0.13 },
  cornerBottomRight: { x: 0.59, y: 1 },
  cornerBottomLeft: { x: 0.1, y: 0.81 },
}

/** The control of the viewer whose `data-paperpic-control` is `name`, which is public and does not depend on the language. */
const control = (page: Page, name: string) => page.locator(`[data-paperpic-control="${name}"]`)

/** Decodes an image the page can fetch, and returns its size. */
function imageSize(page: Page, url: string) {
  return page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob())
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  }, url)
}

/** Drags the top left corner of the open tool towards the middle of the viewer, by a sixth of its size. */
async function dragTopLeftCorner(page: Page) {
  const box = (await control(page, 'cornerTopLeft').boundingBox())!
  const viewer = (await page.locator('.paperpic').boundingBox())!
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + viewer.width / 6, start.y + viewer.height / 6, { steps: 8 })
  await page.mouse.up()
}

/** Where a corner is, in image pixels, as the viewer tells screen readers once an arrow key moves it by 1 screen pixel. */
async function cornerPosition(page: Page, name: string) {
  await control(page, name).press('ArrowUp')
  const announcement = await page.locator('.paperpic-announcement').textContent()
  const [x, y] = announcement!.match(/\d+/g)!.map(Number)
  return { x: x!, y: y! }
}

test('loads an image, finds the document and straightens it in the worker, crops it and applies it', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })

  // The worker starts as Straighten looks for the document. If it cannot load, the viewer works on the main thread
  // without a word, which is the failure this test is here to catch
  const workerStarted = page.waitForEvent('worker')
  await page.goto('/')
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()

  // Done waits until a corner moves, or until the viewer finds the document, which places the corners itself
  await control(page, 'perspective').click()
  const confirm = control(page, 'confirm')
  await expect(confirm).toHaveAttribute('aria-disabled', 'false', { timeout: 15_000 })
  await confirm.click()

  await control(page, 'crop').click()
  await dragTopLeftCorner(page)
  await confirm.click()
  await control(page, 'apply').click()

  const worker = await workerStarted
  // A worker whose script fails to load never answers, so it gets a few seconds
  const answered = await Promise.race([
    worker.evaluate(() => true),
    new Promise<false>(resolve => setTimeout(resolve, 5000, false)),
  ]).catch(() => false)
  expect(answered, 'the worker did not start, so the viewer edited on the main thread').toBe(true)

  const result = page.locator('.result')
  await expect(result).toContainText('Applied', { timeout: 30_000 })
  const href = await result.locator('a').getAttribute('href')
  expect(href).toMatch(/^blob:/)

  const source = await imageSize(page, SAMPLE)
  const applied = await imageSize(page, href!)
  expect(applied.width).toBeGreaterThan(0)
  expect(applied.height).toBeGreaterThan(0)
  expect(applied.width * applied.height).toBeLessThan(source.width * source.height)
  // The photo lies, and the receipt in it stands, so the corners were on the receipt
  expect(source.width).toBeGreaterThan(source.height)
  expect(applied.height).toBeGreaterThan(applied.width)

  // The viewer shows the applied image, ready for another edit
  await expect(edit).toBeEnabled()
  expect(errors).toEqual([])
})

test('keeps the history after Apply, so Undo goes back to the source and Cancel to the last Apply', async ({ page }) => {
  await page.goto('/')
  const source = await imageSize(page, SAMPLE)
  const edit = control(page, 'edit')
  const undo = control(page, 'undo')
  const apply = control(page, 'apply')
  const result = page.locator('.result')
  await expect(edit).toBeEnabled()
  await edit.click()
  // The toolbar has a hidden Rotate left of its own, for a read-only viewer
  await page.locator('.paperpic-edit-bar').locator('[data-paperpic-control="rotateLeft"]').click()
  await apply.click()
  await expect(result).toContainText(`${source.height}×${source.width}`, { timeout: 30_000 })

  // Edit goes on with the rotation, which has nothing new to apply
  await edit.click()
  await expect(undo).toHaveAttribute('aria-disabled', 'false')
  await expect(apply).toHaveAttribute('aria-disabled', 'true')

  // Undo goes back past the Apply, and Cancel, once the user confirms, back to the Apply
  await undo.click()
  await control(page, 'cancel').click()
  await control(page, 'discard').click()
  await expect(edit).toBeEnabled()
  await edit.click()
  await expect(undo).toHaveAttribute('aria-disabled', 'false')

  // With the rotation undone, the result is the source again
  await undo.click()
  await apply.click()
  await expect(result).toContainText(`${source.width}×${source.height}`, { timeout: 30_000 })
})

test('moves one side of Crop alone, even when the pointer drifts along it', async ({ page }) => {
  await page.goto('/')
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()
  await control(page, 'crop').click()

  const center = async (name: string) => {
    const box = (await control(page, name).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const before = { left: await center('cornerTopLeft'), right: await center('cornerBottomRight') }
  const start = await center('sideTop')
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 40, start.y + 60, { steps: 8 })
  await page.mouse.up()

  const after = { left: await center('cornerTopLeft'), right: await center('cornerBottomRight') }
  expect(after.left.y - before.left.y).toBeCloseTo(60, 0)
  expect(after.left.x).toBeCloseTo(before.left.x, 0)
  expect(after.right).toEqual(before.right)
})

test('finds the corners of a document that the photo cuts off', async ({ page }) => {
  await page.goto('/')
  await page.locator('[name="sample"]').selectOption(CUT_SAMPLE)
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()
  await control(page, 'perspective').click()
  await expect(control(page, 'confirm')).toHaveAttribute('aria-disabled', 'false', { timeout: 15_000 })

  const { width, height } = await imageSize(page, CUT_SAMPLE)
  for (const [name, real] of Object.entries(CUT_SAMPLE_CORNERS)) {
    const found = await cornerPosition(page, name)
    expect(Math.abs(found.x / width - real.x), `${name}, across`).toBeLessThan(0.03)
    expect(Math.abs(found.y / height - real.y), `${name}, down`).toBeLessThan(0.03)
  }
})

test('scrolls the tools of a narrow edit bar sideways, so every tool stays in reach', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()

  // The first tool starts inside the row, and the others go on beyond it
  const tools = page.locator('.paperpic-edit-tools')
  const row = (await tools.boundingBox())!
  expect((await control(page, 'crop').boundingBox())!.x).toBeGreaterThanOrEqual(row.x)
  expect(await tools.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)

  // The click scrolls the last tool into view, which a bar that overflowed the viewer could not do
  await control(page, 'watermark').click()
  await expect(control(page, 'watermarkText')).toBeVisible()
})

test('draws the watermark in the direction that its field shows, in a page right to left', async ({ page }) => {
  // Records each direction that a canvas takes, to compare it with the one of the field
  await page.addInitScript(() => {
    const property = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'direction')!
    const seen: string[] = []
    Object.assign(window, { directions: seen })
    Object.defineProperty(CanvasRenderingContext2D.prototype, 'direction', {
      get(this: CanvasRenderingContext2D) {
        return property.get!.call(this)
      },
      set(this: CanvasRenderingContext2D, value: CanvasDirection) {
        seen.push(value)
        property.set!.call(this, value)
      },
    })
  })
  await page.goto('/')
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()
  await control(page, 'watermark').click()
  const field = control(page, 'watermarkText')
  const drawn = () => page.evaluate(() => (window as unknown as { directions: string[] }).directions.at(-1))
  // Each text turns the other way from the one before, so the last direction drawn is always this one's. A Roman
  // numeral and the mark right to left are strong without being letters
  for (const text of ['Hi!', '!שלום', 'Ⅰש', '\u200FHi!']) {
    await field.fill(text)
    const shown = await field.evaluate(element => element.matches(':dir(rtl)')
      ? 'rtl'
      : 'ltr')
    await expect.poll(drawn).toBe(shown)
  }
})
