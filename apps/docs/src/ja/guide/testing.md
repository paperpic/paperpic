---
title: テスト
description: PaperPic を使うアプリのテスト方法。jsdom や happy-dom では代役を使い、ブラウザーでは Playwright で本物のビューアーを動かします。JavaScript、Vue、React 版があります。
---

# テスト

単体テストは、Node の中でブラウザーをまねる jsdom や happy-dom で動かすのが一般的です。自分のコードを確かめるにはそれで十分ですが、PaperPic には足りません。PaperPic は画像をデコードし、canvas に描き、Web Worker で編集しますが、そのどれもがそこにはないからです。そこで役割を分けます。単体テストでは PaperPic の代わりに代役を置き、結果を受け取ったコードの動きだけを確かめます。編集そのものは本物のブラウザーでテストします。

## jsdom と happy-dom では {#dom}

それでも本物のビューアーをマウントすると、次のようになります。

- happy-dom ではツールバーは表示されますが、画像はいつまでも読み込まれません。[`getState()`](../reference/methods#getstate) は `status: 'error'` を返し、`phase: 'load'` 付きの [`error`](../reference/events#error) が届きます。
- jsdom はもっと手前で止まります。`ResizeObserver` がないため、マウントした時点で `ReferenceError: ResizeObserver is not defined` が投げられます。`ResizeObserver` を模したものを入れても happy-dom と同じところで止まり、さらに jsdom が `Not implemented: HTMLCanvasElement's getContext() method` と警告します。

どちらの環境でも、ユーザーが変更の適用までたどり着くことはありません。そのため `apply` はテスト自身が発生させます。

## 単体テストでの代役 {#stand-in}

以下のテストは、[サーバーへのアップロード](../examples/upload)のコードを対象にしています。ユーザーが変更を適用すると、画像をアップロードして「保存しました」と表示するコードです。テストは Vitest 上で jsdom か happy-dom を使って動き、`fetch` を差し替えるので、ネットワークには何も出ていきません。

:::tabs key:framework
== JavaScript

まず例のコードを、ビューアーを作って返す関数にまとめます。たとえば `show-invoice.ts` の `showInvoice(viewer, status)` です。`vi.mock()` で PaperPic をリスナーを記録するだけのクラスに差し替えれば、テストから `apply` のリスナーを直接呼べます。

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// コードが登録したリスナーを記録し、テストから直接呼べるようにする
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

it('編集した請求書を保存する', async () => {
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
  expect(status.textContent).toBe('保存しました')
})
```

== Vue

`stubs` を使うと、Vue Test Utils は PaperPic の場所に空のコンポーネントを描画します。テストはそこから、ビューアーと同じように `apply` を発生させます。

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('編集した請求書を保存する', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic には本物のブラウザーが必要なので、stub で置き換える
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('保存しました'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

`vi.mock()` で PaperPic を、ごく小さな画像で `apply` を送るだけのボタンに差し替え、Testing Library でクリックします。

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic には本物のブラウザーが必要。代わりに、ごく小さな画像を適用するボタンを置く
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
      適用
    </button>
  ),
}))

it('編集した請求書を保存する', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: '適用' }))

  await screen.findByText('保存しました')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

画像に本物のピクセルは要りません。コードが見るのは形式とサイズだけなので、数バイトの `Blob` で足ります。`apply` が運ぶ内容は [`ExportedImage`](../reference/types#exportedimage) にまとまっています。

## Nuxt では {#nuxt}

Nuxt の単体テストは、[`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing) を使って Vitest の `nuxt` 環境で実行します。この環境は happy-dom を使い、設定すれば jsdom にも切り替えられます。どちらの環境でも PaperPic は使えないので、ここでも代役を置きます。代役の使い方は Vue と同じで、違いは 2 つです。まず、`mount()` の代わりに `mountSuspended()` を使い、コンポーネントを Nuxt アプリの中にマウントします。また、`@paperpic/nuxt` が PaperPic を登録するのでコンポーネントは PaperPic をインポートせず、テストでは名前で PaperPic を探します。以下のテストは同じコンポーネントを対象にしています。[Nuxt](../reference/nuxt) のページの説明に沿って Nuxt 向けに書き換え、`Invoice.vue` として保存したものです。

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('編集した請求書を保存する', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic には本物のブラウザーが必要なので、stub で置き換える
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('保存しました'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## 本物のブラウザーでは {#browser}

ブラウザーの中では、ビューアーが実際に動きます。画像を読み込み、worker で編集し、変更を適用します。次の [Playwright](https://playwright.dev) のテストは、請求書を開いて回転させ、変更を適用してアップロードを待ちます。

```ts
import { expect, test } from '@playwright/test'

test('編集した請求書を保存する', async ({ page }) => {
  // data-paperpic-control は言語が変わっても同じ。rotateLeft はツールバーと編集バーの両方にあり、
  // 編集中はツールバーが隠れるので、ロケーターは表示されている方だけを選ぶ
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // サーバーの代わりにアップロードに応答する
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // 画像が表示されると編集ボタンが有効になる
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('保存しました')).toBeVisible()
})
```

- コントロールは名前ではなく `data-paperpic-control` で探します。名前は言語や [`labels`](../reference/options#labels) で変わりますが、この値は変わりません。一覧は[コントロール](../reference/css-tokens#controls)にあります。
- 回転は待ち時間がないので、いちばん手早くテストできる変更です。傾き補正は最初に文書を探し、文書が見つかるかユーザーが角を動かすまで、完了ボタンは押せません。
- [添付してスキャン](../examples/attach-and-scan)のように写真から始めるなら、`setInputFiles()` でファイル入力にファイルを渡します。
- サーバーもまとめてテストしたいときは、`page.route()` を外してください。
