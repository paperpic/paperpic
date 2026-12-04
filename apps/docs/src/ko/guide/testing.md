---
title: 테스트
description: PaperPic을 쓰는 앱을 테스트하는 방법. jsdom이나 happy-dom에서는 대역을 쓰고, 브라우저에서는 Playwright로 실제 뷰어를 실행합니다. JavaScript, Vue, React 버전이 있습니다.
---

# 테스트

단위 테스트는 보통 Node 안에서 브라우저를 흉내 내는 jsdom이나 happy-dom에서 돌립니다. 여러분의 코드를 확인하기에는 충분하지만, PaperPic에는 부족합니다. PaperPic은 이미지를 디코딩하고, canvas에 그리고, Web Worker에서 편집하는데, 그 환경에는 이런 것이 하나도 없기 때문입니다. 그래서 역할을 나눕니다. 단위 테스트에서는 PaperPic 자리에 대역을 두고 여러분의 코드가 결과로 무엇을 하는지만 확인하고, 편집 자체는 실제 브라우저에서 테스트합니다.

## jsdom과 happy-dom에서 {#dom}

그래도 실제 뷰어를 마운트하면 이렇게 됩니다.

- happy-dom에서는 도구 모음은 보이지만 이미지는 끝내 불러오지 못합니다. [`getState()`](../reference/methods#getstate)는 `status: 'error'`를 반환하고, `phase: 'load'`가 담긴 [`error`](../reference/events#error)가 옵니다.
- jsdom은 더 일찍 멈춥니다. `ResizeObserver`가 없어서 마운트하자마자 `ReferenceError: ResizeObserver is not defined`가 발생합니다. `ResizeObserver`를 흉내 낸 것을 넣어도 happy-dom과 같은 지점에서 멈추고, jsdom이 `Not implemented: HTMLCanvasElement's getContext() method` 경고까지 남깁니다.

어느 쪽이든 사용자가 변경 사항 적용까지 갈 수 없으니, `apply`는 테스트가 직접 보냅니다.

## 단위 테스트의 대역 {#stand-in}

아래 테스트는 [서버에 업로드](../examples/upload)의 코드를 다룹니다. 사용자가 변경 사항을 적용하면 이미지를 업로드하고 '저장됨'을 보여 주는 코드입니다. 테스트는 Vitest에서 jsdom이나 happy-dom으로 실행되고, `fetch`를 바꿔 두기 때문에 네트워크로 나가는 요청은 없습니다.

:::tabs key:framework
== JavaScript

먼저 예제 코드를 뷰어를 만들어 반환하는 함수로 옮깁니다. 예를 들면 `show-invoice.ts`의 `showInvoice(viewer, status)`입니다. `vi.mock()`으로 PaperPic을 리스너만 기억하는 클래스로 바꾸면, 테스트에서 `apply` 리스너를 바로 호출할 수 있습니다.

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// 코드가 등록한 리스너를 기억해 두고 테스트에서 바로 호출한다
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

it('편집한 청구서를 저장한다', async () => {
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
  expect(status.textContent).toBe('저장됨')
})
```

== Vue

`stubs`를 쓰면 Vue Test Utils가 PaperPic 자리에 빈 컴포넌트를 렌더링합니다. 테스트는 거기서 뷰어처럼 `apply`를 보냅니다.

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('편집한 청구서를 저장한다', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic에는 실제 브라우저가 필요하므로 stub으로 바꾼다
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('저장됨'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

`vi.mock()`으로 PaperPic을 아주 작은 이미지와 함께 `apply`를 보내는 평범한 버튼으로 바꾸고, Testing Library로 그 버튼을 클릭합니다.

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic에는 실제 브라우저가 필요하다. 대신 아주 작은 이미지를 적용하는 버튼을 둔다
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
      적용
    </button>
  ),
}))

it('편집한 청구서를 저장한다', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: '적용' }))

  await screen.findByText('저장됨')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

이미지에 진짜 픽셀은 필요 없습니다. 코드가 보는 것은 형식과 크기뿐이라 몇 바이트짜리 `Blob`이면 됩니다. `apply`에 담기는 내용은 [`ExportedImage`](../reference/types#exportedimage)에서 볼 수 있습니다.

## Nuxt에서 {#nuxt}

Nuxt의 단위 테스트는 [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing)로 Vitest의 `nuxt` 환경에서 실행합니다. 이 환경은 happy-dom을 쓰고, 설정하면 jsdom으로 바꿀 수 있습니다. 어느 쪽이든 PaperPic은 제대로 동작하지 않으므로 여기서도 대역을 둡니다. 대역은 Vue에서와 같고, 다른 점은 두 가지입니다. 먼저 `mount()` 대신 `mountSuspended()`를 써서 컴포넌트를 Nuxt 앱 안에 마운트합니다. 그리고 `@paperpic/nuxt`가 PaperPic을 등록해 주므로 컴포넌트는 PaperPic을 가져오지 않고, 테스트는 이름으로 PaperPic을 찾습니다. 아래 테스트는 같은 컴포넌트를 다룹니다. [Nuxt](../reference/nuxt) 페이지의 설명대로 Nuxt에 맞게 고쳐 `Invoice.vue`로 저장한 것입니다.

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('편집한 청구서를 저장한다', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic에는 실제 브라우저가 필요하므로 stub으로 바꾼다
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('저장됨'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## 실제 브라우저에서 {#browser}

브라우저에서는 뷰어가 실제로 동작합니다. 이미지를 불러오고, worker에서 편집하고, 변경 사항을 적용합니다. 다음 [Playwright](https://playwright.dev) 테스트는 청구서를 열어 회전시키고, 변경 사항을 적용한 뒤 업로드를 기다립니다.

```ts
import { expect, test } from '@playwright/test'

test('편집한 청구서를 저장한다', async ({ page }) => {
  // data-paperpic-control은 언어가 바뀌어도 그대로다. rotateLeft는 도구 모음과 편집 바에 하나씩 있고,
  // 편집 중에는 도구 모음이 숨겨지므로 로케이터는 보이는 쪽만 고른다
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // 서버 대신 업로드에 응답한다
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // 이미지가 화면에 나오면 편집 버튼이 활성화된다
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('저장됨')).toBeVisible()
})
```

- 컨트롤은 이름 대신 `data-paperpic-control`로 찾으세요. 이름은 언어와 [`labels`](../reference/options#labels)에 따라 바뀌지만, 이 값은 바뀌지 않습니다. 전체 목록은 [컨트롤](../reference/css-tokens#controls)에 있습니다.
- 회전은 기다릴 일이 없어서 가장 빨리 테스트할 수 있는 변경입니다. 기울기 보정은 먼저 문서를 찾고, 문서를 찾거나 사용자가 모서리를 옮기기 전까지 완료 버튼이 비활성 상태입니다.
- [첨부하고 스캔하기](../examples/attach-and-scan)처럼 사진에서 시작하려면 `setInputFiles()`로 파일 입력에 파일을 넘기세요.
- 서버까지 함께 테스트하려면 `page.route()`를 빼면 됩니다.
