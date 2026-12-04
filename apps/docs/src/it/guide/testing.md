---
title: Test
description: Come testare un’app che usa PaperPic, con un sostituto in jsdom o happy-dom e il vero visualizzatore in un browser con Playwright. JavaScript, Vue e React.
---

# Test

Di solito i test unitari girano in jsdom o happy-dom, che imitano un browser dentro Node. Per il tuo codice vanno benissimo, per PaperPic no: decodifica le immagini, le disegna su un canvas e le modifica in un Web Worker, e lì niente di tutto questo esiste. Conviene quindi dividere il lavoro. Nei test unitari metti un sostituto al posto di PaperPic e controlli cosa fa il tuo codice con il risultato. La modifica vera e propria, invece, la provi in un browser vero.

## In jsdom e happy-dom {#dom}

Se ci monti comunque il vero visualizzatore, ecco cosa succede:

- In happy-dom compare la barra degli strumenti, ma l’immagine non si carica mai: [`getState()`](../reference/methods#getstate) restituisce `status: 'error'` e arriva [`error`](../reference/events#error) con `phase: 'load'`.
- jsdom si ferma ancora prima. Non ha `ResizeObserver`, quindi il visualizzatore lancia `ReferenceError: ResizeObserver is not defined` appena viene montato. Simulando `ResizeObserver` arrivi allo stesso punto di happy-dom, e in più jsdom segnala `Not implemented: HTMLCanvasElement's getContext() method`.

In nessuno dei due un utente potrebbe mai arrivare ad applicare le modifiche, quindi è il test stesso a emettere `apply`.

## Un sostituto nei test unitari {#stand-in}

I test qui sotto coprono il codice di [Caricare su un server](../examples/upload): quando l’utente applica le modifiche, carica l’immagine e mostra Salvato. Girano in Vitest con jsdom o happy-dom e sostituiscono `fetch`, così niente finisce in rete.

:::tabs key:framework
== JavaScript

Sposta il codice dell’esempio in una funzione che crea il visualizzatore e lo restituisce, come `showInvoice(viewer, status)` in `show-invoice.ts`. Con `vi.mock()`, PaperPic diventa una classe che si limita a tenere da parte le funzioni in ascolto, e il test chiama direttamente quella di `apply`:

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Tiene da parte le funzioni in ascolto, così il test può chiamarle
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

it('salva la fattura modificata', async () => {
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
  expect(status.textContent).toBe('Salvato')
})
```

== Vue

Con `stubs`, Vue Test Utils mostra un componente vuoto al posto di PaperPic, e il test emette `apply` da lì, come farebbe il visualizzatore:

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('salva la fattura modificata', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic ha bisogno di un browser vero, quindi al suo posto c’è uno stub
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Salvato'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

Con `vi.mock()`, PaperPic diventa un semplice pulsante che emette `apply` con un’immagine minuscola, e Testing Library lo clicca:

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic ha bisogno di un browser vero. Al suo posto, un pulsante che applica un’immagine minuscola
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
      Applica
    </button>
  ),
}))

it('salva la fattura modificata', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Applica' }))

  await screen.findByText('Salvato')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

All’immagine non servono pixel veri: basta un `Blob` di pochi byte, perché al tuo codice interessano solo il tipo e la dimensione. In [`ExportedImage`](../reference/types#exportedimage) trovi tutto quello che porta `apply`.

## Con Nuxt {#nuxt}

In un’app Nuxt, i test unitari girano con [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing), nell’ambiente `nuxt` di Vitest. Quell’ambiente usa happy-dom, oppure jsdom se lo scegli, quindi anche qui PaperPic ha bisogno di un sostituto. Il sostituto funziona come in Vue, con due differenze. `mountSuspended()` prende il posto di `mount()` e monta il componente dentro la tua app Nuxt. E siccome `@paperpic/nuxt` registra PaperPic per te, il tuo componente non lo importa e il test lo trova per nome. Questo test copre lo stesso componente, salvato come `Invoice.vue` e adattato a Nuxt come spiega la pagina [Nuxt](../reference/nuxt):

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('salva la fattura modificata', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic ha bisogno di un browser vero, quindi al suo posto c’è uno stub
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Salvato'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## In un browser vero {#browser}

In un browser il visualizzatore funziona sul serio: carica l’immagine, la modifica nel worker e applica le modifiche. Questo test [Playwright](https://playwright.dev) apre la fattura, la ruota, applica le modifiche e aspetta il caricamento:

```ts
import { expect, test } from '@playwright/test'

test('salva la fattura modificata', async ({ page }) => {
  // data-paperpic-control è uguale in tutte le lingue. Ci sono due rotateLeft, nella barra degli strumenti e in quella di
  // modifica, e durante la modifica la prima è nascosta: il locator tiene il pulsante visibile
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Risponde al caricamento al posto del server
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Modifica si attiva non appena l’immagine è sullo schermo
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Salvato')).toBeVisible()
})
```

- Cerca i controlli con `data-paperpic-control` invece che per nome. I nomi cambiano con la lingua e con [`labels`](../reference/options#labels), questi valori no. Li trovi tutti in [Controlli](../reference/css-tokens#controls).
- Una rotazione è la modifica più rapida da testare, perché non c’è niente da aspettare. Raddrizza cerca prima il documento, e il suo pulsante Fatto resta disattivato finché non lo trova o l’utente non sposta un angolo.
- Per partire da una foto, come in [Allega e scansiona](../examples/attach-and-scan), passa un file al campo file con `setInputFiles()`.
- Se vuoi testare anche il tuo server, togli `page.route()`.
