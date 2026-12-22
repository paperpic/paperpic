---
layout: home
title: PaperPic
titleTemplate: Scanner de documents et visionneuse d’images pour le web
description: "Scanner de documents et visionneuse web open source : redressez, recadrez et nettoyez des photos de tickets et de factures. JavaScript, Vue, React, Nuxt."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: Un scanner de documents open source pour votre application web
  tagline: Vos utilisateurs redressent, recadrent et nettoient des photos de tickets, de factures et d’autres documents, et ceux qui les vérifient les lisent avec le zoom. En JavaScript, Vue, React ou Nuxt, et rien ne quitte l’appareil avant que votre code ne l’envoie.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: Commencer
      link: /fr/guide/getting-started
    - theme: alt
      text: Playground
      link: /fr/playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "Visionneuse"
    details: "Zoomez avec les boutons, la molette ou un pincement, déplacez l’image et adaptez à la largeur les longs tickets. En lecture seule si besoin."
    link: /fr/guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "Redresser et recadrer"
    details: "Transformez une photo prise de biais en page à plat, avec ses proportions estimées ou fixées. La visionneuse trouve les coins, et vous pouvez les faire glisser."
    link: /fr/guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "Nettoyer"
    details: "Transformez une photo pleine d’ombres en noir et blanc net, et réglez la luminosité et le contraste des documents en couleur."
    link: /fr/guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "Masquer"
    details: "Recouvrez un numéro de compte, une signature ou un visage de noir ou de blanc opaque. Le résultat ne contient plus ce qu’il y avait dessous."
    link: /fr/guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "Filigrane"
    details: "Répétez une ligne de texte sur toute l’image, comme l’usage prévu d’une copie, pour qu’elle soit plus difficile à utiliser à d’autres fins."
    link: /fr/guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "Pleine résolution"
    details: "À l’application des modifications, votre code reçoit l’image modifiée sous forme de Blob, traitée dans un Web Worker pour que la page reste réactive."
    link: /fr/guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "Accessible"
    details: "Raccourcis clavier, poignées d’angle qui se déplacent avec les flèches et annonces pour les lecteurs d’écran."
    link: /fr/guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "Tout framework"
    details: "Un cœur pour JavaScript sans framework, des wrappers légers pour Vue et React, un module pour Nuxt, aucune dépendance à l’exécution, et moins de 40 ko avec gzip, styles compris."
    link: /fr/guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "Comparer la photo et le résultat"
  beforeLabel: "Photo"
  afterLabel: "PaperPic"
  beforeAlt: "Photo d’un ticket de caisse sur une table, prise de biais et en partie dans l’ombre"
  afterAlt: "Le même ticket, redressé et nettoyé en noir et blanc"
---

## Démarrer en quelques lignes

Installez le paquet de votre framework, donnez une hauteur au conteneur et écoutez l’événement `apply` :

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'Un ticket de caisse' })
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
  <PaperPic src="/receipt.jpg" alt="Un ticket de caisse" @apply="({ blob }) => upload(blob)" />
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
  return <PaperPic src="/receipt.jpg" alt="Un ticket de caisse" onApply={({ blob }) => upload(blob)} />
}
```

:::

Avec Nuxt, installez [`@paperpic/nuxt`](./reference/nuxt) et ajoutez-le à `modules` : vos templates utilisent alors `<PaperPic>` sans rien importer.

[Bien démarrer](./guide/getting-started) détaille l’installation et chaque étape.
