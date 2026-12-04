---
title: Nuxt
description: Wie das PaperPic-Modul für Nuxt 4 die Vue-Komponente und ihr Stylesheet einrichtet, damit deine Templates den Viewer ohne Import verwenden können.
---

# Nuxt

`@paperpic/nuxt` ist das Modul für Nuxt 4. Es registriert die Komponente `PaperPic` aus [`@paperpic/vue`](./vue) und fügt ihr Stylesheet zu deiner App hinzu, sodass deine Templates den Viewer verwenden können, ohne etwas zu importieren.

## Installation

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

Füge das Modul anschließend in `nuxt.config.ts` hinzu:

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue` kommt mit dem Modul, du musst es also nicht selbst installieren.

## Verwendung

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // Sende das bearbeitete Bild an deinen Server
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

Die Komponente füllt ihr Elternelement aus, gib diesem also eine Höhe. Es ist dieselbe Komponente, die `@paperpic/vue` exportiert, deshalb beschreibt die Seite [Vue](./vue) ihre Props, Ereignisse und Methoden.

Auch die Vue-Beispiele dieser Dokumentation funktionieren in Nuxt. Lass die Zeilen weg, die die Komponente und `style.css` aus `@paperpic/vue` importieren, und importiere die Typen stattdessen aus `@paperpic/nuxt`. Auch Tests ändern sich ein wenig, wie die Seite [Testen](../guide/testing#nuxt) zeigt.

## Lazy Loading {#lazy}

Nuxt registriert die Komponente außerdem als `<LazyPaperPic>`. Diese Variante lädt den Code des Viewers erst herunter, wenn sie zum ersten Mal gerendert wird, etwa wenn jemand einen Dialog öffnet. Eine Seite, die den Viewer nicht sofort zeigt, lädt so weniger Code. Das Stylesheet gehört zur App und ist deshalb schon da, wenn der Viewer erscheint.

## Typen {#types}

`@paperpic/nuxt` exportiert alle Typen von `@paperpic/vue`, importiere deine Typen also von dort, etwa mit `import type { PaperPicInstance } from '@paperpic/nuxt'`. Die Seite [Typen](./types) zeigt, was jeder davon enthält.

## Serverseitiges Rendern

Die Komponente rendert auf dem Server ein leeres Element und erstellt den Viewer im Browser, wenn sie gemountet wird. Du musst sie also nicht in `<ClientOnly>` verpacken.

## Optionen

Das Modul hat noch keine eigenen Optionen. Jeden Viewer richtest du wie in Vue über die Props der Komponente ein.
