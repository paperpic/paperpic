---
title: Nuxt
description: Como o módulo do PaperPic para Nuxt 4 prepara o componente Vue e a folha de estilos dele, para que os seus templates usem o visualizador sem importar nada.
---

# Nuxt

`@paperpic/nuxt` é o módulo para Nuxt 4. Ele registra o componente `PaperPic` de [`@paperpic/vue`](./vue) e adiciona a folha de estilos dele ao seu app, então os seus templates podem usar o visualizador sem importar nada.

## Instalação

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

Depois, adicione o módulo ao `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

O `@paperpic/vue` vem junto com o módulo, então você não precisa instalá-lo.

## Uso

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // Envie a imagem editada para o seu servidor
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

O componente preenche o elemento pai, então defina uma altura para ele. É o mesmo componente que o `@paperpic/vue` exporta, então a página [Vue](./vue) descreve as props, os eventos e os métodos dele.

Os exemplos de Vue desta documentação também funcionam no Nuxt. Tire as linhas que importam o componente e o `style.css` de `@paperpic/vue`, e importe os tipos de `@paperpic/nuxt`. Os testes também mudam um pouco, como mostra a página [Testes](../guide/testing#nuxt).

## Carregamento sob demanda {#lazy}

O Nuxt também registra o componente como `<LazyPaperPic>`, que só baixa o código do visualizador quando ele é renderizado pela primeira vez, por exemplo quando o usuário abre um diálogo. Assim, uma página que não mostra o visualizador logo de cara carrega menos código. A folha de estilos faz parte do app, então já está lá quando o visualizador aparece.

## Tipos {#types}

O `@paperpic/nuxt` exporta todos os tipos de `@paperpic/vue`, então importe os seus tipos dele, por exemplo com `import type { PaperPicInstance } from '@paperpic/nuxt'`. A página [Tipos](./types) mostra o que cada um contém.

## Renderização no servidor

O componente renderiza um elemento vazio no servidor e cria o visualizador no navegador quando é montado, então você não precisa envolvê-lo em `<ClientOnly>`.

## Opções

O módulo ainda não tem opções próprias. Você configura cada visualizador com as props do componente, como no Vue.
