---
title: 测试
description: 如何测试使用 PaperPic 的应用：在 jsdom 或 happy-dom 中使用替身，在浏览器中用 Playwright 测试真实的查看器。包含 JavaScript、Vue 和 React 版本。
---

# 测试

单元测试通常跑在 jsdom 或 happy-dom 里，它们在 Node 中模拟浏览器。测你自己的代码没问题，但测不了 PaperPic：它要解码图片、在 canvas 上绘制，还要在 Web Worker 中编辑，而这些在那里都不存在。所以最好分开测：单元测试里用替身顶替 PaperPic，只检查你的代码怎么处理结果；编辑本身放到真实浏览器里测。

## 在 jsdom 和 happy-dom 中 {#dom}

如果仍然在其中挂载真实的查看器，会出现这些情况：

- happy-dom 会显示工具栏，但图片始终加载不出来：[`getState()`](../reference/methods#getstate) 返回 `status: 'error'`，并收到 `phase: 'load'` 的 [`error`](../reference/events#error)。
- jsdom 失败得更早。它没有 `ResizeObserver`，查看器一挂载就抛出 `ReferenceError: ResizeObserver is not defined`。补上模拟的 `ResizeObserver` 后，结果和 happy-dom 一样，jsdom 还会多报一句 `Not implemented: HTMLCanvasElement's getContext() method`。

无论在哪个环境里，用户都走不到应用修改这一步，所以由测试自己发出 `apply`。

## 单元测试中的替身 {#stand-in}

下面的测试针对[上传到服务器](../examples/upload)里的代码：用户应用修改后，代码上传图片并显示“已保存”。测试在 Vitest 中用 jsdom 或 happy-dom 运行，并替换掉 `fetch`，不会发出任何网络请求。

:::tabs key:framework
== JavaScript

先把示例代码放进一个函数，让它创建并返回查看器，例如 `show-invoice.ts` 中的 `showInvoice(viewer, status)`。`vi.mock()` 把 PaperPic 换成一个只记录监听函数的类，测试就能直接调用 `apply` 的监听函数：

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// 记下代码注册的监听函数，方便测试直接调用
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

it('保存编辑后的发票', async () => {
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
  expect(status.textContent).toBe('已保存')
})
```

== Vue

借助 `stubs`，Vue Test Utils 会在 PaperPic 的位置渲染一个空组件，测试再像查看器一样从它发出 `apply`：

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('保存编辑后的发票', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic 需要真实浏览器，这里用 stub 顶替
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('已保存'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

`vi.mock()` 把 PaperPic 换成一个普通按钮，点击时带着一张极小的图片发出 `apply`，再由 Testing Library 去点击它：

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic 需要真实浏览器。这里换成一个按钮，点击时应用一张极小的图片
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
      应用
    </button>
  ),
}))

it('保存编辑后的发票', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: '应用' }))

  await screen.findByText('已保存')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

图片不需要真实像素，几个字节的 `Blob` 就够了，因为你的代码只关心它的类型和尺寸。`apply` 带来的全部内容见 [`ExportedImage`](../reference/types#exportedimage)。

## 在 Nuxt 中 {#nuxt}

在 Nuxt 中，单元测试借助 [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing) 运行在 Vitest 的 `nuxt` 环境里。这个环境默认使用 happy-dom，也可以改用 jsdom，所以这里同样要给 PaperPic 放一个替身。替身的用法和 Vue 一样，只有两处不同。一是用 `mountSuspended()` 代替 `mount()`，它会把组件挂载到你的 Nuxt 应用里。二是 `@paperpic/nuxt` 已经替你注册了 PaperPic，你的组件不会导入它，所以测试按名字来找它。下面的测试针对同一个组件，它按照 [Nuxt](../reference/nuxt) 页面的说明改写后保存为 `Invoice.vue`：

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('保存编辑后的发票', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic 需要真实浏览器，这里用 stub 顶替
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('已保存'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## 在真实浏览器中 {#browser}

在浏览器里，查看器是真正在运行：加载图片，在 worker 中编辑，再应用修改。下面这个 [Playwright](https://playwright.dev) 测试会打开发票，旋转图片，应用修改，然后等待上传：

```ts
import { expect, test } from '@playwright/test'

test('保存编辑后的发票', async ({ page }) => {
  // data-paperpic-control 在任何语言下都不变。工具栏和编辑栏各有一个 rotateLeft，
  // 编辑时工具栏是隐藏的，所以定位器只取可见的那个
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // 拦截上传并直接响应，这样测试不需要服务器
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // 图片显示后，编辑按钮才会启用
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('已保存')).toBeVisible()
})
```

- 用 `data-paperpic-control` 而不是名称来查找控件。名称会随语言和 [`labels`](../reference/options#labels) 变化，这些值不会。完整列表见[控件](../reference/css-tokens#controls)。
- 旋转是测起来最快的修改，因为不用等待。矫正会先查找文档，在找到文档或用户拖动某个角之前，它的完成按钮一直不可用。
- 如果要像[附加并扫描](../examples/attach-and-scan)那样从照片开始，用 `setInputFiles()` 给文件输入框传一个文件。
- 想连服务器一起测，去掉 `page.route()` 即可。
