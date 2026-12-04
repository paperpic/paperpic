---
title: Nuxt
description: Come il modulo di PaperPic per Nuxt 4 prepara il componente Vue e il suo foglio di stile, così i template usano il visualizzatore senza importare nulla.
---

# Nuxt

`@paperpic/nuxt` è il modulo per Nuxt 4. Registra il componente `PaperPic` di [`@paperpic/vue`](./vue) e aggiunge il suo foglio di stile alla tua app, così i tuoi template possono usare il visualizzatore senza importare nulla.

## Installazione

::: code-group

```sh [npm]
npm install @paperpic/nuxt
```

```sh [pnpm]
pnpm add @paperpic/nuxt
```

```sh [yarn]
yarn add @paperpic/nuxt
```

```sh [bun]
bun add @paperpic/nuxt
```

:::

Poi aggiungi il modulo a `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue` arriva insieme al modulo, quindi non devi installarlo tu.

## Uso

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // Invia l’immagine modificata al tuo server
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

Il componente riempie il suo elemento genitore, quindi assegnagli un’altezza. È lo stesso componente che esporta `@paperpic/vue`, quindi la pagina [Vue](./vue) descrive le sue props, i suoi eventi e i suoi metodi.

Anche gli esempi per Vue di questa documentazione funzionano in Nuxt. Togli le righe che importano il componente e `style.css` da `@paperpic/vue`, e importa invece i tipi da `@paperpic/nuxt`. Anche i test cambiano un po’, come mostra la pagina [Test](../guide/testing#nuxt).

## Caricamento differito {#lazy}

Nuxt registra il componente anche come `<LazyPaperPic>`, che scarica il codice del visualizzatore solo al primo rendering, per esempio quando l’utente apre una finestra di dialogo. Così una pagina che non mostra subito il visualizzatore carica meno codice. Il foglio di stile fa parte dell’app, quindi c’è già quando il visualizzatore compare.

## Tipi {#types}

`@paperpic/nuxt` esporta tutti i tipi di `@paperpic/vue`, quindi importa i tuoi tipi da lì, per esempio con `import type { PaperPicInstance } from '@paperpic/nuxt'`. La pagina [Tipi](./types) mostra cosa contiene ciascuno.

## Rendering lato server

Il componente renderizza un elemento vuoto sul server e crea il visualizzatore nel browser quando viene montato, quindi non serve racchiuderlo in `<ClientOnly>`.

## Opzioni

Il modulo non ha ancora opzioni proprie. Ogni visualizzatore si configura con le props del componente, come in Vue.
