import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

/** The control of the viewer whose `data-paperpic-control` is `name`, which is public and does not depend on the language. */
const control = (page: Page, name: string) => page.locator(`[data-paperpic-control="${name}"]`)

/** Collects the errors of the page, and the warnings of Vue about hydration, which mean the server rendered other markup. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || (message.type() === 'warning' && /hydration/i.test(message.text()))) {
      errors.push(message.text())
    }
  })
  return errors
}

test('renders an empty element on the server', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toMatch(/<div class="paperpic-host stage"><\/div>/)
})

test('auto-imports PaperPic with its stylesheet, and edits in the worker', async ({ page }) => {
  const errors = collectErrors(page)
  // The worker starts as Straighten looks for the document. If it cannot load, the viewer works on the main thread
  // without a word, which is the failure this test is here to catch
  const workerStarted = page.waitForEvent('worker')
  await page.goto('/')

  // The stylesheet makes the root a flex container, which is how the viewer itself tells that it loaded
  await expect(page.locator('.paperpic')).toHaveCSS('display', 'flex')
  const edit = control(page, 'edit')
  await expect(edit).toBeEnabled()
  await edit.click()
  await control(page, 'perspective').click()
  const confirm = control(page, 'confirm')
  await expect(confirm).toHaveAttribute('aria-disabled', 'false', { timeout: 15_000 })
  await confirm.click()
  await control(page, 'apply').click()

  const worker = await workerStarted
  // A worker whose script fails to load never answers, so it gets a few seconds
  const answered = await Promise.race([
    worker.evaluate(() => true),
    new Promise<false>(resolve => setTimeout(resolve, 5000, false)),
  ]).catch(() => false)
  expect(answered, 'the worker did not start, so the viewer edited on the main thread').toBe(true)

  await expect(page.locator('.result')).toContainText('Applied', { timeout: 30_000 })
  await expect(edit).toBeEnabled()
  expect(errors).toEqual([])
})

test('auto-imports LazyPaperPic', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/lazy')
  await expect(control(page, 'edit')).toBeEnabled()
  expect(errors).toEqual([])
})
