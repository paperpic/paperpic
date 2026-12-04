---
title: Tests
description: "Tester une application qui utilise PaperPic : un substitut dans jsdom ou happy-dom, et la vraie visionneuse dans un navigateur avec Playwright."
---

# Tests

Les tests unitaires tournent en général dans jsdom ou happy-dom, qui imitent un navigateur dans Node. C’est parfait pour votre propre code, beaucoup moins pour PaperPic : il décode les images, les dessine sur un canvas et les modifie dans un Web Worker, et rien de tout cela n’existe là-bas. Mieux vaut donc séparer les rôles. Dans les tests unitaires, un substitut prend la place de PaperPic et vous vérifiez ce que votre code fait du résultat. La modification elle-même se teste dans un vrai navigateur.

## Dans jsdom et happy-dom {#dom}

Si vous y montez quand même la vraie visionneuse, voici ce qui se passe :

- Dans happy-dom, la barre d’outils s’affiche, mais l’image ne se charge jamais : [`getState()`](../reference/methods#getstate) renvoie `status: 'error'`, et [`error`](../reference/events#error) arrive avec `phase: 'load'`.
- jsdom échoue plus tôt. Faute de `ResizeObserver`, la visionneuse lève `ReferenceError: ResizeObserver is not defined` dès le montage. Avec un `ResizeObserver` simulé, on arrive au même point que dans happy-dom, et jsdom ajoute `Not implemented: HTMLCanvasElement's getContext() method`.

Dans les deux cas, aucun utilisateur ne pourrait aller jusqu’à appliquer les modifications : c’est donc le test qui émet `apply` lui-même.

## Un substitut dans les tests unitaires {#stand-in}

Les tests ci-dessous couvrent le code de l’exemple [Envoyer à un serveur](../examples/upload) : quand l’utilisateur applique les modifications, il envoie l’image et affiche Enregistré. Ils tournent dans Vitest avec jsdom ou happy-dom et remplacent `fetch`, si bien que rien ne part sur le réseau.

:::tabs key:framework
== JavaScript

Placez le code de l’exemple dans une fonction qui crée la visionneuse et la renvoie, par exemple `showInvoice(viewer, status)` dans `show-invoice.ts`. Avec `vi.mock()`, PaperPic devient une classe qui se contente de garder les fonctions à l’écoute, et le test appelle directement celle de `apply` :

```ts
import { expect, it, vi } from 'vitest'
import { showInvoice } from './show-invoice'

// Garde les fonctions à l’écoute de chaque événement, pour que le test puisse les appeler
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

it('enregistre la facture modifiée', async () => {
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
  expect(status.textContent).toBe('Enregistré')
})
```

== Vue

Grâce à `stubs`, Vue Test Utils affiche un composant vide à la place de PaperPic, et le test émet `apply` depuis celui-ci, comme le ferait la visionneuse :

```ts
import { PaperPic } from '@paperpic/vue'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('enregistre la facture modifiée', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic a besoin d’un vrai navigateur : un stub prend sa place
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Enregistré'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

== React

Avec `vi.mock()`, PaperPic devient un simple bouton qui émet `apply` avec une toute petite image, et Testing Library clique dessus :

```tsx
import type { ExportedImage } from '@paperpic/react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Invoice } from './Invoice'

// PaperPic a besoin d’un vrai navigateur. À sa place, un bouton qui applique une toute petite image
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
      Appliquer
    </button>
  ),
}))

it('enregistre la facture modifiée', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  render(<Invoice />)

  fireEvent.click(screen.getByRole('button', { name: 'Appliquer' }))

  await screen.findByText('Enregistré')
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

:::

Pas besoin de vrais pixels : un `Blob` de quelques octets suffit, car votre code ne regarde que son type et sa taille. [`ExportedImage`](../reference/types#exportedimage) détaille tout ce que transporte `apply`.

## Avec Nuxt {#nuxt}

Dans une application Nuxt, les tests unitaires passent par [`@nuxt/test-utils`](https://nuxt.com/docs/getting-started/testing), qui les exécute dans l’environnement `nuxt` de Vitest. Cet environnement s’appuie sur happy-dom, ou sur jsdom si vous le choisissez : PaperPic a donc toujours besoin d’un substitut. Celui-ci fonctionne comme avec Vue, à deux différences près. `mountSuspended()` prend la place de `mount()` et monte le composant dans votre application Nuxt. Et comme `@paperpic/nuxt` enregistre PaperPic pour vous, votre composant ne l’importe pas, et le test le trouve par son nom. Ce test couvre le même composant, placé dans `Invoice.vue` et adapté à Nuxt comme l’explique la page [Nuxt](../reference/nuxt) :

```ts
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Invoice from './Invoice.vue'

it('enregistre la facture modifiée', async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  // PaperPic a besoin d’un vrai navigateur : un stub prend sa place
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

  await vi.waitFor(() => expect(wrapper.text()).toContain('Enregistré'))
  expect(fetch).toHaveBeenCalledWith('/api/documents/42', expect.objectContaining({ method: 'PUT' }))
})
```

## Dans un vrai navigateur {#browser}

Dans un navigateur, la visionneuse fonctionne pour de bon : elle charge l’image, la modifie dans le worker et applique les modifications. Ce test [Playwright](https://playwright.dev) ouvre la facture, la fait pivoter, applique les modifications et attend l’envoi :

```ts
import { expect, test } from '@playwright/test'

test('enregistre la facture modifiée', async ({ page }) => {
  // data-paperpic-control ne change pas avec la langue. Il existe deux rotateLeft, dans la barre d’outils et dans la barre
  // de modification, et la première est masquée pendant l’édition : le localisateur garde le bouton visible
  const control = (name: string) => page.locator(`[data-paperpic-control="${name}"]`).filter({ visible: true })
  // Répond à l’envoi à la place du serveur
  await page.route('**/api/documents/42', route => route.fulfill({ status: 204 }))

  await page.goto('/invoices/42')
  // Modifier devient actif dès que l’image est affichée
  await expect(control('edit')).toBeEnabled()
  await control('edit').click()
  await control('rotateLeft').click()
  const saved = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/api/documents/42'))
  await control('apply').click()

  await saved
  await expect(page.getByText('Enregistré')).toBeVisible()
})
```

- Repérez les contrôles par `data-paperpic-control` plutôt que par leur nom. Les noms changent avec la langue et avec [`labels`](../reference/options#labels), pas ces valeurs. Vous les trouverez toutes dans [Contrôles](../reference/css-tokens#controls).
- Une rotation est la modification la plus rapide à tester, car il n’y a rien à attendre. Redresser cherche d’abord le document, et son bouton Terminé reste désactivé tant qu’il ne l’a pas trouvé ou que l’utilisateur n’a pas déplacé un coin.
- Pour partir d’une photo, comme dans [Joindre et numériser](../examples/attach-and-scan), donnez un fichier au champ de fichier avec `setInputFiles()`.
- Pour tester aussi votre serveur, retirez `page.route()`.
