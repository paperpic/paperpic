---
title: Testes
description: "Como testar um app que usa o PaperPic: um substituto no jsdom ou no happy-dom e o visualizador real num navegador com Playwright."
---

# Testes

Testes unitários costumam rodar no jsdom ou no happy-dom, que imitam um navegador dentro do Node. Para o seu código, isso basta, mas não para o PaperPic: ele decodifica imagens, desenha num canvas e edita num Web Worker, e nada disso existe ali. O jeito é dividir o trabalho. Nos testes unitários, você coloca um substituto no lugar do PaperPic e confere o que o seu código faz com o resultado. A edição em si, você testa num navegador de verdade.

## No jsdom e no happy-dom {#dom}

Se você montar o visualizador real ali mesmo assim, acontece o seguinte:

- No happy-dom, a barra de ferramentas aparece, mas a imagem nunca carrega: [`getState()`](../reference/methods#getstate) retorna `status: 'error'` e chega [`error`](../reference/events#error) com `phase: 'load'`.
- O jsdom falha antes. Como não tem `ResizeObserver`, o visualizador lança `ReferenceError: ResizeObserver is not defined` logo ao ser montado. Simulando o `ResizeObserver`, você chega ao mesmo ponto do happy-dom, e o jsdom ainda avisa `Not implemented: HTMLCanvasElement's getContext() method`.

Em nenhum dos dois um usuário chegaria a aplicar as alterações, então é o próprio teste que emite `apply`.

## Um substituto nos testes unitários {#stand-in}

Os testes abaixo cobrem o código de [Enviar para um servidor](../examples/upload): quando o usuário aplica as alterações, ele envia a imagem e mostra Salvo. Eles rodam no Vitest com jsdom ou happy-dom e substituem o `fetch`, para que nada vá para a rede.

:::tabs key:framework
== JavaScript

Passe o código do exemplo para uma função que cria o visualizador e o retorna, como `showInvoice(viewer, status)` em `show-invoice.ts`. Com `vi.mock()`, o PaperPic vira uma classe que só guarda as funções que escutam os eventos, e o teste chama direto a de `apply`:

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Guarda as funções que escutam cada evento, para o teste poder chamá-las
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

it('salva a fatura editada', async () => {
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
  expect(status.textContent).toBe('Salvo')
})
```

== Vue

Com `stubs`, o Vue Test Utils renderiza um componente vazio no lugar do PaperPic, e o teste emite `apply` a partir dele, como o visualizador faria:

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('salva a fatura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // O PaperPic precisa de um navegador de verdade, então um stub entra no lugar dele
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Salvo'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

Com `vi.mock()`, o PaperPic vira um botão simples que emite `apply` com uma imagem minúscula, e o Testing Library clica nele:

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// O PaperPic precisa de um navegador de verdade. No lugar dele, um botão que aplica uma imagem minúscula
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
      Aplicar
    </button>
  ),
}))

it('salva a fatura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))

  await screen.findByText('Salvo')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

A imagem não precisa de pixels de verdade: um `Blob` de poucos bytes basta, porque o seu código só se importa com o tipo e o tamanho. Em [`ExportedImage`](../reference/types#exportedimage) está tudo o que `apply` traz.

## No Nuxt {#nuxt}

No Nuxt, os testes unitários rodam com o [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing), no ambiente `nuxt` do Vitest. Esse ambiente usa o happy-dom, ou o jsdom se você preferir, então o PaperPic continua precisando de um substituto. O substituto funciona como no Vue, com duas mudanças. O `mountSuspended()` toma o lugar do `mount()` e monta o componente dentro do seu app Nuxt. E como o `@paperpic/nuxt` registra o PaperPic para você, o seu componente não o importa, e o teste o encontra pelo nome. Este teste cobre o mesmo componente, salvo como `Invoice.vue` e adaptado ao Nuxt como explica a página [Nuxt](../reference/nuxt):

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('salva a fatura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // O PaperPic precisa de um navegador de verdade, então um stub entra no lugar dele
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Salvo'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## Num navegador de verdade {#browser}

Num navegador, o visualizador funciona de verdade: carrega a imagem, edita no worker e aplica as alterações. Este teste do [Playwright](https://playwright.dev) abre a fatura, gira a imagem, aplica as alterações e espera o envio:

```ts
import { expect, test } from '@playwright/test'

test('salva a fatura editada', async ({ page }) => {
  // data-paperpic-control é igual em todos os idiomas. Há dois rotateLeft, na barra de ferramentas e na barra de
  // edição, e a primeira fica escondida durante a edição, então o localizador fica com o botão visível
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Responde ao envio no lugar do servidor
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Editar fica ativo assim que a imagem aparece na tela
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Salvo')).toBeVisible()
})
```

- Encontre os controles por `data-paperpic-control`, e não pelo nome. Os nomes mudam com o idioma e com [`labels`](../reference/options#labels); esses valores, não. Todos estão em [Controles](../reference/css-tokens#controls).
- Um giro é a alteração mais rápida de testar, porque não há nada para esperar. Endireitar primeiro procura o documento, e o botão Concluído dele fica desativado até encontrar um ou até o usuário mover um canto.
- Para começar com uma foto, como em [Anexar e digitalizar](../examples/attach-and-scan), passe um arquivo para o campo de arquivo com `setInputFiles()`.
- Se quiser testar o seu servidor também, tire o `page.route()`.
