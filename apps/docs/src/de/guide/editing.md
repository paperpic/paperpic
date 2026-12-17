---
title: Bearbeitung
description: Wie der Bearbeitungsmodus von PaperPic funktioniert, von Bearbeiten bis Übernehmen, mit Werkzeugen, Rückgängig, Wiederholen, Vorschau und Ereignissen.
---

# Bearbeitung

Das Foto eines Dokuments braucht meist ein paar Korrekturen, bevor es sich lohnt, es zu behalten. Der Bearbeitungsmodus bündelt sie: Der Nutzer macht die Änderungen, prüft sie und übernimmt alle auf einmal. Im [Playground](../playground) kannst du den ganzen Bearbeitungsmodus ausprobieren.

## Der Ablauf

1. Der Nutzer drückt Bearbeiten, den Stift in der Werkzeugleiste. Die Werkzeugleiste blendet sich aus, damit nichts das Bild verdeckt, und die Bearbeitungsleiste erscheint unten im Viewer.
2. Nach links drehen und Spiegeln fügen sofort eine Änderung hinzu. Die übrigen Werkzeuge öffnen ein Bedienfeld in der Bearbeitungsleiste, und ein Druck auf Fertig fügt das, was der Nutzer dort gewählt hat, als eine Änderung hinzu. Mit Rückgängig und Wiederholen geht man durch die Änderungen.
3. Bei einem Druck auf Übernehmen berechnet der Viewer das Ergebnis und kehrt zur Ansicht zurück. Abbrechen verwirft die Änderungen seit dem letzten Übernehmen und fragt vorher nach, wenn es welche gibt.

Nichts verändert das Bild vor dem Übernehmen. Bis dahin sind die Änderungen eine Liste, die der Viewer als Vorschau zeigt.

In einem schmalen Viewer hat die Bearbeitungsleiste zwei Zeilen: oben die Werkzeuge oder das Bedienfeld des offenen Werkzeugs, unten links Abbrechen und rechts Übernehmen oder Fertig. Ab 38rem Breite passt alles in eine Zeile. In beiden Fällen behält die Leiste ihre Höhe, wenn sich ein Werkzeug öffnet, sodass das Bild an seinem Platz bleibt. Ein Punkt markiert Anpassen, Bereinigen und Wasserzeichen, solange ihre Einstellung gilt.

## Werkzeuge

| Werkzeug                                     | Was es tut                                                       | Id            |
| -------------------------------------------- | ---------------------------------------------------------------- | ------------- |
| [Zuschneiden](./tools/crop)                  | Behält den Teil des Bildes innerhalb von vier Ecken              | `crop`        |
| [Begradigen](./tools/straighten)             | Macht aus einem schräg aufgenommenen Foto eine flache Seite      | `perspective` |
| [Nach links drehen](./tools/rotate-and-flip) | Dreht das Bild um eine Vierteldrehung nach links                 | `rotate`      |
| [Spiegeln](./tools/rotate-and-flip)          | Spiegelt das Bild von links nach rechts                          | `flip`        |
| [Anpassen](./tools/adjust)                   | Ändert Helligkeit und Kontrast                                   | `adjust`      |
| [Bereinigen](./tools/clean-up)               | Macht das Dokument grau oder zu klarem Schwarzweiß ohne Schatten | `finish`      |
| [Abdecken](./tools/redact)                   | Überdeckt einen Bereich mit deckendem Schwarz oder Weiß          | `redact`      |
| [Wasserzeichen](./tools/watermark)           | Wiederholt eine Textzeile über das ganze Bild                    | `watermark`   |

Die Option [`tools`](../reference/options#tools) wählt aus, welche die Bearbeitungsleiste anbietet:

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  tools: ['crop', 'perspective', 'rotate'],
})
```

== Vue

```vue
<script setup lang="ts">
import type { ToolId } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']
</script>

<template>
  <PaperPic src="/receipt.jpg" :tools />
</template>
```

== React

```tsx
import type { ToolId } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']

export function Receipt() {
  return <PaperPic src="/receipt.jpg" tools={tools} />
}
```

:::

Zuschneiden, Begradigen, Abdecken, Anpassen, Bereinigen und Wasserzeichen öffnen ein Bedienfeld anstelle der Werkzeuge. Solange eines davon offen ist, sind die anderen Werkzeuge, Rückgängig, Wiederholen und Übernehmen gesperrt. Mit Fertig oder `Enter` kommt das, was im Werkzeug gewählt ist, zu den Änderungen hinzu, mit Dieses Werkzeug abbrechen oder `Esc` wird es verworfen.

In einem Bedienfeld sieht das Bild so aus, wie das Ergebnis wird, mit Bereinigen und Wasserzeichen. Zuschneiden und Begradigen zeigen es ohne das Wasserzeichen, das über dem Bild, das sie hinterlassen, neu angeordnet wird, und Begradigen zeigt das Foto außerdem ohne Schwarzweiß, damit die Ränder des Papiers sichtbar bleiben.

## Vorschau und Übernehmen {#apply}

Während der Bearbeitung zeigt der Viewer die Änderungen als Vorschau auf einer Kopie des Bildes mit etwa 2 Megapixeln, damit er auch bei großen Fotos schnell bleibt. Stark vergrößert wirkt die Vorschau weicher als das Ergebnis. Beim Übernehmen wird jede Änderung in voller Auflösung oder in [`maxOutputSize`](../reference/options#maxoutputsize) berechnet, in einem Web Worker.

Das Übernehmen lässt sich nicht unterbrechen. Es sperrt die Bedienelemente und zeigt eine Meldung, solange es läuft. Danach ersetzt das Ergebnis das angezeigte Bild, und der Viewer kehrt in den Ansichtsmodus zurück. Schlägt es fehl, bleibt die Bearbeitung offen, damit der Nutzer es erneut versuchen kann.

Der Verlauf bleibt nach dem Übernehmen erhalten. Drückt der Nutzer erneut auf Bearbeiten, kommen dieselben Änderungen zurück, und Rückgängig geht über das Übernehmen hinaus bis zum Original zurück. Übernehmen ist wieder verfügbar, sobald sich etwas ändert, und Abbrechen kehrt zum letzten Übernehmen zurück. Jedes Ergebnis wird aus dem Original berechnet, dein Code braucht also nur das letzte. Soll jede Bearbeitung beim Ergebnis beginnen, setze [`keepHistory: false`](../reference/options#keephistory).

## Was dein Code erhält

| Ereignis | Wann                                                                                          |
| -------- | --------------------------------------------------------------------------------------------- |
| `apply`  | Wenn das Ergebnis fertig ist, mit `{ blob, width, height, type }`                             |
| `change` | Jedes Mal, wenn der Nutzer oder eine Methode den [Zustand](../reference/state) ändert         |
| `error`  | Wenn das Bild nicht geladen oder eine Bearbeitung nicht angezeigt oder übernommen werden kann |

:::tabs key:framework
== JavaScript

```ts
pic.on('apply', ({ blob }) => upload(blob))
pic.on('error', ({ error }) => console.error(error))
```

== Vue

```vue
<PaperPic
  src="/receipt.jpg"
  @apply="({ blob }) => upload(blob)"
  @error="({ error }) => console.error(error)"
/>
```

== React

```tsx
<PaperPic
  src="/receipt.jpg"
  onApply={({ blob }) => upload(blob)}
  onError={({ error }) => console.error(error)}
/>
```

:::

## Was die Änderungen verwirft

- Abbrechen, nachdem der Nutzer bestätigt hat, oder [`cancel()`](../reference/methods#cancel), das nicht nachfragt.
- Ein neuer `src`, oder [`reload()`](../reference/methods#reload), während der Bearbeitung.
- Eine Änderung von `editable` während der Bearbeitung.
- Das Ausschalten von [`keepHistory`](../reference/options#keephistory) während der Bearbeitung, nach einem Übernehmen.

Nach dem Übernehmen bewirkt derselbe `src` ein zweites Mal nichts, das Ergebnis bleibt also sichtbar. [`reload()`](../reference/methods#reload) holt das Original zurück und beendet den Verlauf.

## Tastatur

Mit dem Fokus auf dem Viewer gibt es Tasten zum Rückgängigmachen, Wiederholen, Bestätigen und Abbrechen. [Barrierefreiheit](./accessibility#keyboard) listet alle auf.
