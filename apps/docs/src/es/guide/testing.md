---
title: Pruebas
description: Cómo probar una app que usa PaperPic, con un sustituto en jsdom o happy-dom y el visor real en un navegador con Playwright. JavaScript, Vue y React.
---

# Pruebas

Las pruebas unitarias suelen ejecutarse en jsdom o happy-dom, que imitan un navegador dentro de Node. Para tu código van bien, pero PaperPic necesita cosas que ahí no existen: decodifica las imágenes, las dibuja en un canvas y las edita en un Web Worker. Lo práctico es repartir el trabajo. En las pruebas unitarias pones un sustituto en el lugar de PaperPic y compruebas qué hace tu código con el resultado. La edición, en cambio, la pruebas en un navegador de verdad.

## En jsdom y happy-dom {#dom}

Si aun así montas ahí el visor real, esto es lo que pasa:

- En happy-dom aparece la barra de herramientas, pero la imagen no llega a cargarse nunca: [`getState()`](../reference/methods#getstate) devuelve `status: 'error'` y llega el evento [`error`](../reference/events#error) con `phase: 'load'`.
- En jsdom falla antes. Como no tiene `ResizeObserver`, el visor lanza `ReferenceError: ResizeObserver is not defined` nada más montarse. Si simulas `ResizeObserver`, acabas en el mismo punto que con happy-dom, y además jsdom se queja con `Not implemented: HTMLCanvasElement's getContext() method`.

En ninguno de los dos podría un usuario llegar a aplicar los cambios, así que es la propia prueba la que emite `apply`.

## Un sustituto en las pruebas unitarias {#stand-in}

Las pruebas de abajo cubren el código de [Subir a un servidor](../examples/upload): cuando el usuario aplica los cambios, sube la imagen y muestra Guardado. Se ejecutan en Vitest con jsdom o happy-dom, y sustituyen `fetch` para que nada salga a la red.

:::tabs key:framework
== JavaScript

Mueve el código del ejemplo a una función que cree el visor y lo devuelva, como `showInvoice(viewer, status)` en `show-invoice.ts`. Con `vi.mock()`, PaperPic pasa a ser una clase que solo guarda las funciones que escuchan sus eventos, y la prueba llama directamente a la de `apply`:

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Guarda las funciones que escuchan cada evento, para que la prueba pueda llamarlas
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

it('guarda la factura editada', async () => {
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
  expect(status.textContent).toBe('Guardado')
})
```

== Vue

Con `stubs`, Vue Test Utils pone un componente vacío donde iría PaperPic, y la prueba emite `apply` desde él, igual que haría el visor:

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('guarda la factura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic necesita un navegador de verdad, así que un stub ocupa su lugar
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Guardado'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

Con `vi.mock()`, PaperPic pasa a ser un simple botón que emite `apply` con una imagen diminuta, y Testing Library lo pulsa:

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic necesita un navegador de verdad. En su lugar va un botón que aplica una imagen diminuta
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

it('guarda la factura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))

  await screen.findByText('Guardado')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

La imagen no necesita píxeles de verdad: basta un `Blob` de unos pocos bytes, porque a tu código solo le importan su tipo y su tamaño. En [`ExportedImage`](../reference/types#exportedimage) tienes todo lo que trae `apply`.

## En Nuxt {#nuxt}

En Nuxt, las pruebas unitarias se ejecutan con [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing), en el entorno `nuxt` de Vitest. Ese entorno usa happy-dom, o jsdom si lo eliges, así que PaperPic sigue necesitando un sustituto. El sustituto funciona igual que en Vue, con dos cambios. `mountSuspended()` ocupa el lugar de `mount()` y monta el componente dentro de tu app de Nuxt. Y como `@paperpic/nuxt` registra PaperPic por ti, tu componente no lo importa y la prueba lo encuentra por su nombre. Esta prueba cubre el mismo componente, guardado como `Invoice.vue` y adaptado a Nuxt como explica la página [Nuxt](../reference/nuxt):

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('guarda la factura editada', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic necesita un navegador de verdad, así que un stub ocupa su lugar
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Guardado'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## En un navegador de verdad {#browser}

En un navegador, el visor funciona de verdad: carga la imagen, la edita en el worker y aplica los cambios. Esta prueba de [Playwright](https://playwright.dev) abre la factura, la gira, aplica los cambios y espera a que se suba:

```ts
import { expect, test } from '@playwright/test'

test('guarda la factura editada', async ({ page }) => {
  // data-paperpic-control es igual en todos los idiomas. Hay dos rotateLeft, el de la barra de herramientas y el de la barra
  // de edición, y el primero se oculta al editar, así que el localizador se queda con el visible
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Responde a la subida, así la prueba no necesita servidor
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Editar se activa cuando la imagen ya está en pantalla
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Guardado')).toBeVisible()
})
```

- Busca los controles por `data-paperpic-control` y no por su nombre. Los nombres cambian con el idioma y con [`labels`](../reference/options#labels); estos valores, no. Los tienes todos en [Controles](../reference/css-tokens#controls).
- Un giro es el cambio más rápido de probar, porque no hay nada que esperar. Enderezar primero busca el documento, y su botón Aceptar sigue desactivado hasta que lo encuentra o el usuario mueve una esquina.
- Para empezar desde una foto, como en [Adjuntar y escanear](../examples/attach-and-scan), pásale un archivo al input con `setInputFiles()`.
- Si quieres probar también tu servidor, quita `page.route()`.
