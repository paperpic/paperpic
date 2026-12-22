---
layout: home
title: PaperPic
titleTemplate: Scanner de documentos e visualizador de imagens para a web
description: "Scanner de documentos e visualizador open source para apps web: endireite, corte e limpe fotos de recibos e notas fiscais. JavaScript, Vue, React e Nuxt."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: Um scanner de documentos open source para o seu app web
  tagline: Deixe os usuários endireitarem, cortarem e limparem fotos de recibos, notas fiscais e outros documentos, e quem os revisa lê-los com zoom. Com JavaScript, Vue, React ou Nuxt, e nada sai do dispositivo até o seu código enviar.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: Começar
      link: /pt/guide/getting-started
    - theme: alt
      text: Playground
      link: /pt/playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "Visualizador"
    details: "Dê zoom com os botões, a roda ou a pinça, mova a imagem e encaixe na largura recibos longos. Somente leitura quando precisar."
    link: /pt/guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "Endireitar e recortar"
    details: "Transforme uma foto tirada em ângulo numa página plana, com as proporções estimadas ou definidas. O visualizador encontra os cantos, e você pode arrastá-los."
    link: /pt/guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "Limpar"
    details: "Transforme uma foto com sombras num preto e branco nítido, e ajuste brilho e contraste de documentos coloridos."
    link: /pt/guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "Ocultar"
    details: "Cubra um número de conta, uma assinatura ou um rosto com preto ou branco sólidos. O resultado deixa de conter o que estava por baixo."
    link: /pt/guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "Marca d’água"
    details: "Repita uma linha de texto sobre toda a imagem, como a finalidade de uma cópia, para que fique mais difícil usá-la para outra coisa."
    link: /pt/guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "Resolução completa"
    details: "Ao aplicar as alterações, o seu código recebe a imagem editada como um Blob, processada num Web Worker para a página não travar."
    link: /pt/guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "Acessível"
    details: "Atalhos de teclado, alças de canto que se movem com as setas e anúncios para leitores de tela."
    link: /pt/guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "Qualquer framework"
    details: "Um core para JavaScript sem framework, wrappers leves para Vue e React, um módulo para Nuxt, nenhuma dependência em tempo de execução e menos de 40 kB com gzip, estilos incluídos."
    link: /pt/guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "Compare a foto e o resultado"
  beforeLabel: "Foto"
  afterLabel: "PaperPic"
  beforeAlt: "Foto de um recibo sobre uma mesa, tirada em ângulo e em parte na sombra"
  afterAlt: "O mesmo recibo, endireitado e limpo em preto e branco"
---

## Comece em poucas linhas

Instale o pacote do seu framework, dê uma altura ao contêiner e escute o evento `apply`:

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'Um recibo' })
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
  <PaperPic src="/receipt.jpg" alt="Um recibo" @apply="({ blob }) => upload(blob)" />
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
  return <PaperPic src="/receipt.jpg" alt="Um recibo" onApply={({ blob }) => upload(blob)} />
}
```

:::

No Nuxt, instale o [`@paperpic/nuxt`](./reference/nuxt) e adicione-o a `modules`: os seus templates usam o `<PaperPic>` sem importar nada.

[Primeiros passos](./guide/getting-started) explica a instalação e cada etapa.
