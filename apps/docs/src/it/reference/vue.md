---
title: Vue
description: Come il componente PaperPic per Vue trasforma le opzioni, gli eventi e i metodi del core in props, eventi del componente e una template ref.
---

# Vue

`@paperpic/vue` avvolge il visualizzatore in un componente per Vue 3.5 o successivo. Le opzioni sono props, gli eventi sono eventi del componente, e i metodi stanno sull’`instance` che il componente espone.

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'

function upload({ blob }: ExportedImage) {
  // Invia l’immagine modificata al tuo server
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="Uno scontrino" @apply="upload" />
  </div>
</template>
```

Il componente riempie il suo elemento genitore, quindi assegnagli un’altezza.

## Props

Ogni [opzione](./options) è una prop con lo stesso nome, come `:editable="false"` o `:aspect-ratio="210 / 297"`. Una prop cambiata arriva al visualizzatore tramite `setOptions()`. `class` e `style` vanno all’elemento che contiene il visualizzatore, che ha anche la classe `paperpic-host`.

Un oggetto o un array con lo stesso contenuto di prima, come `:tools="['crop', 'rotate']"`, non cambia nulla, quindi il template può costruirli. Una funzione è nuova a ogni render del genitore, quindi costruisci con `computed` i `labels` che contengono funzioni, come `zoomLevel`.

## Eventi

| Evento     | Dati                                           |
| ---------- | ---------------------------------------------- |
| `apply`    | [`ExportedImage`](./types#exportedimage)       |
| `change`   | [`PaperPicState`](./state)                     |
| `download` | [`PaperPicDownload`](./types#paperpicdownload) |
| `error`    | `{ error, phase }`                             |
| `load`     | [`Size`](./types#size)                         |

[Eventi](./events) descrive ciascuno. Una prop cambiata non emette mai `change`. [Stato](./state#in-step) mostra come tenere lo stato in uno `shallowRef` con `@change`, `@load` ed `@error`.

## Metodi {#methods}

Il componente espone il visualizzatore come `instance`, con i [metodi](./methods), come `zoomIn()` o `apply()`. È `null` finché il componente non viene montato:

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import { useTemplateRef } from 'vue'

const pic = useTemplateRef('pic')
</script>

<template>
  <button type="button" @click="pic?.instance?.zoomIn()">
    Ingrandisci
  </button>
  <div style="height: 480px">
    <PaperPic ref="pic" src="/receipt.jpg" :toolbar="false" />
  </div>
</template>
```

Il componente crea il visualizzatore quando viene montato e lo distrugge quando viene smontato, quindi non chiamare `destroy()`. Cambia le props invece di chiamare `setOptions()`, che il prossimo cambio di una prop annullerebbe, e usa gli eventi del componente invece di `on()`.

Passare di nuovo lo stesso `src` non ricarica l’immagine, quindi conserva il risultato di una modifica. Per riavere l’originale, chiama `instance.reload()`.

## Tipi {#types}

`@paperpic/vue` esporta tutti i tipi di `@paperpic/core`, quindi non devi installarlo: [Tipi](./types) li mostra uno per uno. Esporta anche i tipi del componente: [`PaperPicProps`](./types#paperpicprops), con le sue props, e [`PaperPicInstance`](./types#paperpicinstance), il visualizzatore di `instance`.

## Rendering lato server

Con il rendering lato server, come in Nuxt, il componente renderizza un elemento vuoto sul server e crea il visualizzatore nel browser. In un’app Nuxt, [`@paperpic/nuxt`](./nuxt) prepara per te il componente e il suo foglio di stile.
