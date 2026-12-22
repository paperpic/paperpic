---
layout: home
title: PaperPic
titleTemplate: Escáner de documentos y visor de imágenes para la web
description: "Escáner de documentos y visor de imágenes open source para apps web: endereza, recorta y limpia fotos de tickets y facturas. JavaScript, Vue, React y Nuxt."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: Un escáner de documentos open source para tu app web
  tagline: Deja que los usuarios enderecen, recorten y limpien fotos de tickets, facturas y otros documentos, y que quien los revisa los lea con zoom. Con JavaScript, Vue, React o Nuxt, y nada sale del dispositivo hasta que tu código lo envía.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: Empezar
      link: /es/guide/getting-started
    - theme: alt
      text: Playground
      link: /es/playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "Visor"
    details: "Haz zoom con los botones, la rueda o pellizcando, desplázate y encaja a lo ancho los tiques largos. De solo lectura si lo necesitas."
    link: /es/guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "Enderezar y recortar"
    details: "Convierte una foto hecha en ángulo en una página plana, con sus proporciones estimadas o fijadas. El visor encuentra las esquinas, y puedes arrastrarlas."
    link: /es/guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "Limpiar"
    details: "Convierte una foto con sombras en un blanco y negro nítido, y ajusta el brillo y el contraste de los documentos en color."
    link: /es/guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "Tapar"
    details: "Cubre un número de cuenta, una firma o una cara con negro o blanco sólidos. El resultado ya no contiene lo que había debajo."
    link: /es/guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "Marca de agua"
    details: "Repite una línea de texto sobre toda la imagen, como para qué es una copia, y así costará más usarla para otra cosa."
    link: /es/guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "Resolución completa"
    details: "Al aplicar los cambios, tu código recibe la imagen editada como un Blob, procesada en un Web Worker para que la página no se bloquee."
    link: /es/guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "Accesible"
    details: "Atajos de teclado, tiradores de esquina que se mueven con las flechas y anuncios para lectores de pantalla."
    link: /es/guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "Cualquier framework"
    details: "Un core para JavaScript sin framework, wrappers ligeros para Vue y React, un módulo para Nuxt, sin dependencias en tiempo de ejecución y menos de 40 kB con gzip, estilos incluidos."
    link: /es/guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "Compara la foto y el resultado"
  beforeLabel: "Foto"
  afterLabel: "PaperPic"
  beforeAlt: "Foto de un tique sobre una mesa, hecha en ángulo y en parte a la sombra"
  afterAlt: "El mismo tique, enderezado y limpiado en blanco y negro"
---

## Empieza en pocas líneas

Instala el paquete de tu framework, da una altura al contenedor y escucha el evento `apply`:

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'Un tique' })
pic.on('apply', ({ blob }) => upload(blob))
```

== Vue

```sh
npm install @paperpic/vue
```

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'
</script>

<template>
  <PaperPic src="/receipt.jpg" alt="Un tique" @apply="({ blob }) => upload(blob)" />
</template>
```

== React

```sh
npm install @paperpic/react
```

```tsx
import { PaperPic } from '@paperpic/react'
import '@paperpic/react/style.css'

export function Receipt() {
  return <PaperPic src="/receipt.jpg" alt="Un tique" onApply={({ blob }) => upload(blob)} />
}
```

:::

En Nuxt, instala [`@paperpic/nuxt`](./reference/nuxt) y añádelo a `modules`: tus plantillas usan `<PaperPic>` sin importar nada.

[Primeros pasos](./guide/getting-started) explica la instalación y cada paso.
