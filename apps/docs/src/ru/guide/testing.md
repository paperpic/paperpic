---
title: Тестирование
description: Как тестировать приложение с PaperPic, с заменой в jsdom или happy-dom и настоящим просмотрщиком в браузере через Playwright. JavaScript, Vue и React.
---

# Тестирование

Модульные тесты обычно запускают в jsdom или happy-dom: они имитируют браузер внутри Node. Для вашего кода этого хватает, а для PaperPic — нет. Он декодирует изображения, рисует их на canvas и редактирует в Web Worker, а там ничего этого нет. Поэтому работу удобно разделить. В модульных тестах на месте PaperPic стоит замена, и вы проверяете, что ваш код делает с результатом. Само редактирование проверяйте в настоящем браузере.

## В jsdom и happy-dom {#dom}

Если всё же смонтировать там настоящий просмотрщик, получится вот что:

- В happy-dom панель инструментов появляется, но изображение так и не загружается: [`getState()`](../reference/methods#getstate) возвращает `status: 'error'`, а [`error`](../reference/events#error) приходит с `phase: 'load'`.
- jsdom ломается ещё раньше. В нём нет `ResizeObserver`, поэтому сразу при монтировании просмотрщик выбрасывает `ReferenceError: ResizeObserver is not defined`. Если подставить имитацию `ResizeObserver`, вы дойдёте до того же места, что и в happy-dom, а jsdom вдобавок напишет `Not implemented: HTMLCanvasElement's getContext() method`.

Ни там, ни там пользователь не дошёл бы до применения изменений, поэтому `apply` отправляет сам тест.

## Замена в модульных тестах {#stand-in}

Тесты ниже проверяют код из примера [Загрузка на сервер](../examples/upload): когда пользователь применяет изменения, код загружает изображение и показывает «Сохранено». Тесты работают в Vitest с jsdom или happy-dom и подменяют `fetch`, так что в сеть ничего не уходит.

:::tabs key:framework
== JavaScript

Вынесите код примера в функцию, которая создаёт просмотрщик и возвращает его, например `showInvoice(viewer, status)` в `show-invoice.ts`. `vi.mock()` превращает PaperPic в класс, который только запоминает слушателей, и тест сразу вызывает слушатель `apply`:

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Запоминает слушателей, которых добавляет код, чтобы тест мог их вызвать
const listeners = vi.hoisted(() => new Map<string, (payload: unknown) => unknown>())

vi.mock('@paperpic/core', () => ({
  PaperPic: class {
    on(name: string, listener: (payload: unknown) => unknown) {
      listeners.set(name, listener)
      return () => listeners.delete(name)
    }

    destroy() {}
  },
}))

it('сохраняет отредактированный счёт', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  const status = document.createElement('p')
  showInvoice(document.createElement('div'), status)

  await listeners.get('apply')?.({
    blob: new Blob(['png']),
    type: 'image/png',
    width: 1,
    height: 1,
  })

  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
  expect(status.textContent).toBe('Сохранено')
})
```

== Vue

С `stubs` Vue Test Utils рисует на месте PaperPic пустой компонент, и тест отправляет из него `apply`, как это сделал бы просмотрщик:

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('сохраняет отредактированный счёт', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic нужен настоящий браузер, поэтому вместо него stub
  const wrapper = mount(Invoice, {
    global: {
      stubs: { PaperPic: true },
    },
  })

  wrapper.findComponent(PaperPic).vm.$emit('apply', {
    blob: new Blob(['png']),
    type: 'image/png',
    width: 1,
    height: 1,
  })

  await vi.waitFor(() => expect(wrapper.text()).toContain('Сохранено'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

`vi.mock()` превращает PaperPic в обычную кнопку, которая отправляет `apply` с крошечным изображением, а Testing Library нажимает её:

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic нужен настоящий браузер. Вместо него кнопка, которая применяет крошечное изображение
vi.mock('@paperpic/react', () => ({
  PaperPic: ({ onApply }: { onApply?: (image: ExportedImage) => void }) => (
    <button
      type="button"
      onClick={() => onApply?.({
        blob: new Blob(['png']),
        type: 'image/png',
        width: 1,
        height: 1,
      })}
    >
      Применить
    </button>
  ),
}))

it('сохраняет отредактированный счёт', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Применить' }))

  await screen.findByText('Сохранено')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

Настоящие пиксели не нужны: хватит `Blob` в несколько байт, ведь вашему коду важны только тип и размер. Всё, что приходит в `apply`, описано в [`ExportedImage`](../reference/types#exportedimage).

## В Nuxt {#nuxt}

В Nuxt модульные тесты запускаются через [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing) в окружении `nuxt` для Vitest. Это окружение работает на happy-dom или, если вы так настроите, на jsdom, поэтому PaperPic и здесь нужна замена. Замена делается так же, как во Vue, с двумя отличиями. `mountSuspended()` используется вместо `mount()` и монтирует компонент внутри вашего приложения Nuxt. А поскольку `@paperpic/nuxt` сам регистрирует PaperPic, ваш компонент его не импортирует, и тест находит его по имени. Этот тест проверяет тот же компонент, сохранённый как `Invoice.vue` и переделанный под Nuxt, как описано на странице [Nuxt](../reference/nuxt):

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('сохраняет отредактированный счёт', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic нужен настоящий браузер, поэтому вместо него stub
  const wrapper = await mountSuspended(Invoice, {
    global: {
      stubs: { PaperPic: true },
    },
  })

  wrapper.findComponent({ name: 'PaperPic' }).vm.$emit('apply', {
    blob: new Blob(['png']),
    type: 'image/png',
    width: 1,
    height: 1,
  })

  await vi.waitFor(() => expect(wrapper.text()).toContain('Сохранено'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## В настоящем браузере {#browser}

В браузере просмотрщик работает по-настоящему: загружает изображение, редактирует его в worker и применяет изменения. Этот тест [Playwright](https://playwright.dev) открывает счёт, поворачивает изображение, применяет изменения и ждёт загрузки:

```ts
import { expect, test } from '@playwright/test'

test('сохраняет отредактированный счёт', async ({ page }) => {
  // data-paperpic-control не зависит от языка. rotateLeft есть и на панели инструментов, и на панели редактирования,
  // а при редактировании панель инструментов скрыта, поэтому локатор берёт видимую кнопку
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Отвечает на загрузку вместо сервера
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Кнопка «Редактировать» становится доступной, когда изображение уже на экране
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Сохранено')).toBeVisible()
})
```

- Ищите элементы управления по `data-paperpic-control`, а не по названию. Названия меняются вместе с языком и [`labels`](../reference/options#labels), а эти значения — нет. Полный список — в разделе [Элементы управления](../reference/css-tokens#controls).
- Поворот — самое быстрое изменение для теста: ждать ничего не нужно. «Выровнять» сначала ищет документ, и кнопка «Готово» неактивна, пока он не найден или пока пользователь не сдвинет угол.
- Чтобы начать с фото, как в [Прикрепить и отсканировать](../examples/attach-and-scan), передайте файл в поле выбора файла через `setInputFiles()`.
- Чтобы заодно проверить и свой сервер, уберите `page.route()`.
