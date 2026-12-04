---
title: Nuxt
description: Cómo el módulo de PaperPic para Nuxt 4 prepara el componente de Vue y su hoja de estilos, para que tus plantillas usen el visor sin importar nada.
---

# Nuxt

`@paperpic/nuxt` es el módulo para Nuxt 4. Registra el componente `PaperPic` de [`@paperpic/vue`](./vue) y añade su hoja de estilos a tu app, así que tus plantillas pueden usar el visor sin importar nada.

## Instalación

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

Después, añade el módulo a `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue` viene con el módulo, así que no tienes que instalarlo tú.

## Uso

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // Envía la imagen editada a tu servidor
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

El componente llena su elemento padre, así que dale una altura al padre. Es el mismo componente que exporta `@paperpic/vue`, así que la página [Vue](./vue) describe sus props, eventos y métodos.

Los ejemplos de Vue de esta documentación también funcionan en Nuxt. Quita las líneas que importan el componente y `style.css` desde `@paperpic/vue`, e importa los tipos desde `@paperpic/nuxt`. Las pruebas también cambian un poco, como muestra la página [Pruebas](../guide/testing#nuxt).

## Carga diferida {#lazy}

Nuxt también registra el componente como `<LazyPaperPic>`, que descarga el código del visor solo cuando se renderiza por primera vez, por ejemplo cuando el usuario abre un diálogo. Así, una página que no muestra el visor desde el principio carga menos código. La hoja de estilos forma parte de la app, así que ya está ahí cuando aparece el visor.

## Tipos {#types}

`@paperpic/nuxt` exporta todos los tipos de `@paperpic/vue`, así que importa tus tipos desde él, por ejemplo `import type { PaperPicInstance } from '@paperpic/nuxt'`. La página [Tipos](./types) muestra qué contiene cada uno.

## Renderizado en el servidor

El componente renderiza un elemento vacío en el servidor y crea el visor en el navegador cuando se monta, así que no hace falta envolverlo en `<ClientOnly>`.

## Opciones

El módulo todavía no tiene opciones propias. Cada visor se configura con las props del componente, igual que en Vue.
