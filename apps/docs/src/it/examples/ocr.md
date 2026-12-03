---
title: Preparare documenti per OCR e IA
description: "Esempio completo: raddrizza uno scontrino e rendilo in bianco e nero in PaperPic prima che il tuo server lo legga con un OCR o con un modello di IA."
---

# Preparare documenti per OCR e IA

Le app che leggono scontrini e fatture di solito mandano la foto a un OCR, come Tesseract o un servizio cloud, oppure a un modello di IA in grado di leggere immagini. Con le foto vere, però, entrambi fanno fatica: scattate di sbieco, con le ombre e mezzo tavolo intorno al foglio. L’OCR salta delle parole e il modello si perde nello sfondo. In questo esempio l’utente raddrizza e ritaglia la pagina prima dell’invio, e l’immagine parte in bianco e nero.

PaperPic non legge il testo: lo fa il tuo server, con il servizio che preferisci. La foto non lascia il browser finché il tuo codice non invia il risultato.

Questa funzione manda l’immagine al tuo server, che la legge e risponde con i campi che ha trovato:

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

Appena la foto compare, la modifica parte già in bianco e nero, così all’utente resta solo da raddrizzare la pagina e applicare le modifiche:

:::tabs key:framework
== JavaScript

```html
<label>
  Foto dello scontrino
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
  alt: 'Lo scontrino che hai allegato',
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

// Il bianco e nero conta come una modifica: l’utente può annullarla o scegliere Grigio in Pulisci
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Lettura…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = 'Non è stato possibile leggere lo scontrino'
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

// Il bianco e nero conta come una modifica: l’utente può annullarla o scegliere Grigio in Pulisci
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Lettura…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = 'Non è stato possibile leggere lo scontrino'
  }
}
</script>

<template>
  <label>
    Foto dello scontrino
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="Lo scontrino che hai allegato"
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

  // Il bianco e nero conta come una modifica: l’utente può annullarla o scegliere Grigio in Pulisci
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Lettura…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('Non è stato possibile leggere lo scontrino')
    }
  }

  return (
    <>
      <label>
        Foto dello scontrino
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="Lo scontrino che hai allegato"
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

## Note

- Per l’OCR, la cosa che aiuta di più è Raddrizza: spiana la pagina perché le righe di testo siano dritte e taglia via il tavolo. Trova il foglio da solo all’apertura, e l’utente deve solo controllare gli angoli. `tools` lascia fuori Capovolgi e Regola, che a uno scontrino non servono quasi mai.
- Il bianco e nero elimina ombre e luce irregolare, che i motori OCR come Tesseract scambiano per rumore, e produce un PNG leggero. I modelli di IA però leggono anche i colori: se il documento ha foto, timbri o un totale evidenziato, togli `setFinish()` o lascia che l’utente scelga Grigio.
- I modelli di IA rimpiccioliscono le immagini grandi prima di leggerle, e molti fanno pagare in base alle dimensioni. Con 2000 pixel sul lato più lungo, i caratteri piccoli restano leggibili e il caricamento leggero. Controlla i limiti del tuo modello o servizio OCR.
- Se l’immagine va a un servizio esterno, l’utente può prima coprire un numero di conto, una firma o un volto con [Copri](../guide/tools/redact). Quando applica le modifiche, quelle aree vengono scritte nei pixel, quindi il servizio non riceve mai ciò che c’era sotto. Invia sempre il risultato, mai l’immagine originale.
- Con un modello di IA, il tuo server può chiedere esattamente i campi che gli servono, come esercente, data e totale, in formato JSON, e restituire così quello che si aspetta `readReceipt`.
