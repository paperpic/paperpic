---
title: Testen
description: So testest du eine App mit PaperPic, mit einem Platzhalter in jsdom oder happy-dom und dem echten Viewer im Browser mit Playwright. JavaScript, Vue, React.
---

# Testen

Unit-Tests laufen meist in jsdom oder happy-dom, die in Node einen Browser nachahmen. Für deinen eigenen Code reicht das, für PaperPic nicht: Es dekodiert Bilder, zeichnet sie auf ein Canvas und bearbeitet sie in einem Web Worker, und nichts davon gibt es dort. Teile die Arbeit deshalb auf. In Unit-Tests setzt du einen Platzhalter an die Stelle von PaperPic und prüfst, was dein Code mit dem Ergebnis macht. Das Bearbeiten selbst testest du in einem echten Browser.

## In jsdom und happy-dom {#dom}

Bindest du den echten Viewer trotzdem dort ein, passiert Folgendes:

- happy-dom zeigt die Werkzeugleiste, aber das Bild lädt nie: [`getState()`](../reference/methods#getstate) gibt `status: 'error'` zurück, und [`error`](../reference/events#error) kommt mit `phase: 'load'`.
- jsdom scheitert schon früher. Ohne `ResizeObserver` wirft der Viewer beim Einbinden `ReferenceError: ResizeObserver is not defined`. Mit einem nachgebildeten `ResizeObserver` kommst du so weit wie in happy-dom, und jsdom meldet zusätzlich `Not implemented: HTMLCanvasElement's getContext() method`.

In beiden Fällen käme kein Nutzer je bis zum Übernehmen der Änderungen. Deshalb sendet der Test `apply` selbst.

## Ein Platzhalter in Unit-Tests {#stand-in}

Die Tests unten prüfen den Code aus [Auf einen Server hochladen](../examples/upload): Sobald der Nutzer die Änderungen übernimmt, lädt er das Bild hoch und zeigt Gespeichert an. Sie laufen in Vitest mit jsdom oder happy-dom und ersetzen `fetch`, damit nichts ins Netz geht.

:::tabs key:framework
== JavaScript

Verschiebe den Code des Beispiels in eine Funktion, die den Viewer erstellt und zurückgibt, etwa `showInvoice(viewer, status)` in `show-invoice.ts`. Mit `vi.mock()` wird PaperPic zu einer Klasse, die sich nur die Listener merkt, und der Test ruft den von `apply` direkt auf:

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Merkt sich die Listener des Codes, damit der Test sie aufrufen kann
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

it('speichert die bearbeitete Rechnung', async () => {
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
  expect(status.textContent).toBe('Gespeichert')
})
```

== Vue

Über `stubs` rendert Vue Test Utils eine leere Komponente an der Stelle von PaperPic, und der Test sendet von dort `apply`, so wie es der Viewer tun würde:

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('speichert die bearbeitete Rechnung', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic braucht einen echten Browser, also springt ein Stub ein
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Gespeichert'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

Mit `vi.mock()` wird PaperPic zu einer einfachen Schaltfläche, die `apply` mit einem winzigen Bild sendet, und Testing Library klickt sie an:

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic braucht einen echten Browser. Stattdessen übernimmt eine Schaltfläche ein winziges Bild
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
      Übernehmen
    </button>
  ),
}))

it('speichert die bearbeitete Rechnung', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Übernehmen' }))

  await screen.findByText('Gespeichert')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

Echte Pixel braucht das Bild nicht: Ein `Blob` aus ein paar Bytes genügt, denn dein Code achtet nur auf Typ und Größe. Was `apply` alles mitbringt, steht unter [`ExportedImage`](../reference/types#exportedimage).

## In Nuxt {#nuxt}

In Nuxt laufen Unit-Tests mit [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing) in der `nuxt`-Umgebung von Vitest. Diese Umgebung läuft auf happy-dom oder, wenn du es so einstellst, auf jsdom, also braucht PaperPic auch hier einen Platzhalter. Er funktioniert wie in Vue, mit zwei Unterschieden. `mountSuspended()` ersetzt `mount()` und mountet die Komponente innerhalb deiner Nuxt-App. Außerdem registriert `@paperpic/nuxt` PaperPic für dich, deine Komponente importiert es also nicht, und der Test findet es über seinen Namen. Dieser Test prüft dieselbe Komponente, gespeichert als `Invoice.vue` und für Nuxt angepasst, wie die Seite [Nuxt](../reference/nuxt) erklärt:

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('speichert die bearbeitete Rechnung', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic braucht einen echten Browser, also springt ein Stub ein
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Gespeichert'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## In einem echten Browser {#browser}

Im Browser läuft der Viewer wirklich: Er lädt das Bild, bearbeitet es im Worker und übernimmt die Änderungen. Dieser [Playwright](https://playwright.dev)-Test öffnet die Rechnung, dreht sie, übernimmt die Änderungen und wartet auf den Upload:

```ts
import { expect, test } from '@playwright/test'

test('speichert die bearbeitete Rechnung', async ({ page }) => {
  // data-paperpic-control ist in jeder Sprache gleich. rotateLeft gibt es zweimal, in der Werkzeugleiste und in der
  // Bearbeitungsleiste, und beim Bearbeiten ist die Werkzeugleiste ausgeblendet. Der Locator nimmt die sichtbare
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Beantwortet den Upload, so braucht der Test keinen Server
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Bearbeiten ist aktiv, sobald das Bild angezeigt wird
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Gespeichert')).toBeVisible()
})
```

- Finde die Bedienelemente über `data-paperpic-control` statt über ihre Namen. Die Namen ändern sich mit der Sprache und mit [`labels`](../reference/options#labels), diese Werte nicht. Alle stehen unter [Bedienelemente](../reference/css-tokens#controls).
- Eine Drehung lässt sich am schnellsten testen, weil nichts warten muss. Begradigen sucht erst das Dokument, und seine Schaltfläche Fertig bleibt deaktiviert, bis es eines findet oder der Nutzer eine Ecke verschiebt.
- Um mit einem Foto zu beginnen, wie in [Anhängen und scannen](../examples/attach-and-scan), gib dem Dateifeld mit `setInputFiles()` eine Datei.
- Wenn du auch deinen Server testen willst, nimm `page.route()` heraus.
