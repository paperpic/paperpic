---
title: Dokumente für OCR und KI vorbereiten
description: "Vollständiges Beispiel: einen Kassenbon in PaperPic begradigen und schwarzweiß machen, bevor dein Server ihn per OCR oder mit einem KI-Modell liest."
---

# Dokumente für OCR und KI vorbereiten

Apps, die Kassenbons und Rechnungen auslesen, schicken das Foto meist an eine OCR wie Tesseract oder einen Cloud-Dienst, oder an ein KI-Modell, das Bilder lesen kann. Mit echten Fotos tun sich beide schwer: schräg aufgenommen, mit Schatten und dem halben Tisch rund ums Papier. Die OCR verschluckt Wörter, und das Modell verzettelt sich im Hintergrund. In diesem Beispiel begradigt und beschneidet der Nutzer die Seite vorher, und das Bild wird in Schwarzweiß verschickt.

PaperPic liest den Text nicht, das übernimmt dein Server mit dem Dienst deiner Wahl. Das Foto verlässt den Browser erst, wenn dein Code das Ergebnis sendet.

Diese Funktion schickt das Bild an deinen Server, der es ausliest und mit den gefundenen Feldern antwortet:

```ts
interface Receipt {
  date: string
  merchant: string
  total: string
}

async function readReceipt(blob: Blob, type: string): Promise<Receipt> {
  const body = new FormData()
  body.append('image', blob, `receipt.${type.split('/')[1]}`)
  const response = await fetch('/api/receipts/read', { method: 'POST', body })
  if (!response.ok) {
    throw new Error(`Reading failed with status ${response.status}`)
  }
  return response.json()
}
```

Sobald das Foto zu sehen ist, beginnt die Bearbeitung schon in Schwarzweiß. Der Nutzer muss nur noch die Seite begradigen und die Änderungen übernehmen:

:::tabs key:framework
== JavaScript

```html
<label>
  Foto des Kassenbons
  <input id="photo" type="file" accept="image/*" capture="environment" />
</label>
<div id="viewer" style="height: 480px"></div>
<p id="status" role="status"></p>
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const input = document.querySelector<HTMLInputElement>('#photo')!
const status = document.querySelector('#status')!

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, {
  alt: 'Der Kassenbon, den du angehängt hast',
  tools: [
    'perspective',
    'crop',
    'rotate',
    'finish',
    'redact',
  ],
  maxOutputSize: 2000,
})

input.addEventListener('change', () => {
  const file = input.files?.[0]
  input.value = ''
  if (file) {
    status.textContent = ''
    pic.setOptions({ src: file })
  }
})

// Schwarzweiß zählt als eine Änderung: Der Nutzer kann sie rückgängig machen oder in Bereinigen Graustufen wählen
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Wird gelesen…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = 'Der Kassenbon konnte nicht gelesen werden'
  }
})
```

== Vue

```vue
<script setup lang="ts">
import type { ExportedImage, ToolId } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'
import { shallowRef, useTemplateRef } from 'vue'
import '@paperpic/vue/style.css'

const tools: ToolId[] = [
  'perspective',
  'crop',
  'rotate',
  'finish',
  'redact',
]

const pic = useTemplateRef('pic')
const photo = shallowRef<File>()
const status = shallowRef('')

function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) {
    status.value = ''
    photo.value = file
  }
}

// Schwarzweiß zählt als eine Änderung: Der Nutzer kann sie rückgängig machen oder in Bereinigen Graustufen wählen
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Wird gelesen…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = 'Der Kassenbon konnte nicht gelesen werden'
  }
}
</script>

<template>
  <label>
    Foto des Kassenbons
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="Der Kassenbon, den du angehängt hast"
      :tools="tools"
      :max-output-size="2000"
      @load="start"
      @apply="read"
    />
  </div>
  <p role="status">
    {{ status }}
  </p>
</template>
```

== React

```tsx
import type { ExportedImage, PaperPicInstance, ToolId } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'
import { useRef, useState } from 'react'
import '@paperpic/react/style.css'

const tools: ToolId[] = [
  'perspective',
  'crop',
  'rotate',
  'finish',
  'redact',
]

export function ReadReceipt() {
  const picRef = useRef<PaperPicInstance>(null)
  const [photo, setPhoto] = useState<File>()
  const [status, setStatus] = useState('')

  function choose(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (file) {
      setStatus('')
      setPhoto(file)
    }
  }

  // Schwarzweiß zählt als eine Änderung: Der Nutzer kann sie rückgängig machen oder in Bereinigen Graustufen wählen
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Wird gelesen…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('Der Kassenbon konnte nicht gelesen werden')
    }
  }

  return (
    <>
      <label>
        Foto des Kassenbons
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="Der Kassenbon, den du angehängt hast"
            tools={tools}
            maxOutputSize={2000}
            onLoad={start}
            onApply={read}
          />
        </div>
      )}
      <p role="status">{status}</p>
    </>
  )
}
```

:::

## Hinweise

- Am meisten hilft der OCR Begradigen: Es legt die Seite flach, damit die Textzeilen gerade verlaufen, und schneidet den Tisch weg. Das Papier findet es beim Öffnen von selbst, der Nutzer prüft nur noch die Ecken. `tools` lässt Spiegeln und Anpassen weg, die ein Kassenbon kaum braucht.
- Schwarzweiß entfernt Schatten und ungleichmäßiges Licht, die OCR-Engines wie Tesseract für Rauschen halten, und ergibt ein kleines PNG. KI-Modelle lesen allerdings auch Farben: Hat das Dokument Fotos, Stempel oder eine markierte Summe, lass `setFinish()` weg oder den Nutzer Graustufen wählen.
- KI-Modelle verkleinern große Bilder vor dem Lesen, und viele rechnen nach Bildgröße ab. Mit 2000 Pixeln an der längsten Seite bleibt Kleingedrucktes lesbar und der Upload klein. Sieh nach, welche Grenzen dein Modell oder OCR-Dienst hat.
- Geht das Bild an einen externen Dienst, kann der Nutzer vorher eine Kontonummer, eine Unterschrift oder ein Gesicht mit [Abdecken](../guide/tools/redact) verdecken. Beim Übernehmen der Änderungen werden diese Bereiche fest in die Pixel geschrieben, der Dienst bekommt also nie zu sehen, was darunter war. Sende immer das Ergebnis, nie das Quellbild.
- Bei einem KI-Modell kann dein Server genau die Felder anfordern, die er braucht, etwa Händler, Datum und Summe, und zwar als JSON. So gibt er direkt zurück, was `readReceipt` erwartet.
