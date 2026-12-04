---
title: Nuxt
description: "Comment le module PaperPic pour Nuxt 4 met en place le composant Vue et sa feuille de style : vos templates utilisent la visionneuse sans rien importer."
---

# Nuxt

`@paperpic/nuxt` est le module pour Nuxt 4. Il enregistre le composant `PaperPic` de [`@paperpic/vue`](./vue) et ajoute sa feuille de style à votre application : vos templates peuvent ainsi utiliser la visionneuse sans rien importer.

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

Ajoutez ensuite le module à `nuxt.config.ts` :

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue` est fourni avec le module, vous n’avez donc pas besoin de l’installer vous-même.

## Utilisation

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // Envoyez l’image modifiée à votre serveur
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

Le composant remplit son élément parent : donnez une hauteur au parent. C’est le même composant que celui qu’exporte `@paperpic/vue`, donc la page [Vue](./vue) décrit ses props, ses événements et ses méthodes.

Les exemples Vue de cette documentation fonctionnent aussi dans Nuxt. Retirez les lignes qui importent le composant et `style.css` depuis `@paperpic/vue`, et importez plutôt les types depuis `@paperpic/nuxt`. Les tests changent eux aussi un peu, comme le montre la page [Tests](../guide/testing#nuxt).

## Chargement différé {#lazy}

Nuxt enregistre aussi le composant sous le nom `<LazyPaperPic>`, qui ne télécharge le code de la visionneuse qu’à son premier rendu, par exemple quand l’utilisateur ouvre une boîte de dialogue. Une page qui n’affiche pas la visionneuse tout de suite charge ainsi moins de code. La feuille de style fait partie de l’application, elle est donc déjà là quand la visionneuse apparaît.

## Types {#types}

`@paperpic/nuxt` exporte tous les types de `@paperpic/vue` : importez donc vos types depuis ce paquet, par exemple avec `import type { PaperPicInstance } from '@paperpic/nuxt'`. La page [Types](./types) montre ce que contient chacun d’eux.

## Rendu côté serveur

Le composant rend un élément vide sur le serveur et crée la visionneuse dans le navigateur à son montage. Inutile donc de l’envelopper dans `<ClientOnly>`.

## Options

Le module n’a pas encore d’options propres. Vous configurez chaque visionneuse avec les props du composant, comme avec Vue.
