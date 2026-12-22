---
layout: home
title: PaperPic
titleTemplate: Dokumentenscanner und Bild-Viewer für das Web
description: "Open-Source-Dokumentenscanner und Bild-Viewer fürs Web: Fotos von Belegen und Rechnungen begradigen, beschneiden, bereinigen. JavaScript, Vue, React, Nuxt."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: Ein Open-Source-Dokumentenscanner für deine Web-App
  tagline: Lass Nutzer Fotos von Belegen, Rechnungen und anderen Dokumenten begradigen, beschneiden und bereinigen, und Prüfer sie mit Zoom lesen. Mit JavaScript, Vue, React oder Nuxt, und nichts verlässt das Gerät, bis dein Code es sendet.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: Loslegen
      link: /de/guide/getting-started
    - theme: alt
      text: Playground
      link: /de/playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "Viewer"
    details: "Zoome mit den Schaltflächen, dem Mausrad oder zwei Fingern, verschiebe das Bild und passe die Breite langer Kassenbons ein. Schreibgeschützt, wenn nötig."
    link: /de/guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "Begradigen und zuschneiden"
    details: "Mach aus einem schrägen Foto eine flache Seite, mit geschätztem oder festem Seitenverhältnis. Der Viewer findet die Ecken, und du kannst sie ziehen."
    link: /de/guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "Bereinigen"
    details: "Mach aus einem Foto mit Schatten klares Schwarzweiß, und passe Helligkeit und Kontrast farbiger Dokumente an."
    link: /de/guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "Abdecken"
    details: "Überdecke eine Kontonummer, eine Unterschrift oder ein Gesicht mit deckendem Schwarz oder Weiß. Das Ergebnis enthält nicht mehr, was darunter lag."
    link: /de/guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "Wasserzeichen"
    details: "Wiederhole eine Textzeile über das ganze Bild, etwa wofür eine Kopie gedacht ist, damit sie sich schwerer für etwas anderes verwenden lässt."
    link: /de/guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "Volle Auflösung"
    details: "Beim Übernehmen bekommt dein Code das bearbeitete Bild als Blob, verarbeitet in einem Web Worker, damit die Seite reaktionsschnell bleibt."
    link: /de/guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "Barrierefrei"
    details: "Tastenkürzel, Eckgriffe, die sich mit den Pfeiltasten bewegen, und Ansagen für Screenreader."
    link: /de/guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "Jedes Framework"
    details: "Ein Kern für JavaScript ohne Framework, schlanke Wrapper für Vue und React, ein Modul für Nuxt, keine Laufzeitabhängigkeiten und unter 40 kB mit gzip, Styles inklusive."
    link: /de/guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "Foto und Ergebnis vergleichen"
  beforeLabel: "Foto"
  afterLabel: "PaperPic"
  beforeAlt: "Foto eines Kassenbons auf einem Tisch, schräg aufgenommen und teils im Schatten"
  afterAlt: "Derselbe Kassenbon, begradigt und zu Schwarzweiß bereinigt"
---

## In wenigen Zeilen loslegen

Installiere das Paket für dein Framework, gib dem Container eine Höhe und reagiere auf das Ereignis `apply`:

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: 'Ein Kassenbon' })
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
  <PaperPic src="/receipt.jpg" alt="Ein Kassenbon" @apply="({ blob }) => upload(blob)" />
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
  return <PaperPic src="/receipt.jpg" alt="Ein Kassenbon" onApply={({ blob }) => upload(blob)} />
}
```

:::

In Nuxt installierst du [`@paperpic/nuxt`](./reference/nuxt) und trägst es unter `modules` ein. Dann verwenden deine Templates `<PaperPic>`, ohne etwas zu importieren.

[Erste Schritte](./guide/getting-started) erklärt die Installation und jeden Schritt.
