---
title: Preparar documentos para OCR e IA
description: "Ejemplo completo: endereza un tique y pásalo a blanco y negro en PaperPic antes de que tu servidor lo lea con OCR o con un modelo de IA."
---

# Preparar documentos para OCR e IA

Las apps que leen tiques y facturas suelen mandar la foto a un OCR, como Tesseract o un servicio en la nube, o a un modelo de IA capaz de leer imágenes. Y a los dos les cuesta con fotos reales: hechas de lado, con sombras y con media mesa alrededor del papel. El OCR se come palabras y el modelo pierde el tiempo con el fondo. En este ejemplo, el usuario endereza y recorta la página antes de enviarla, y la imagen sale en blanco y negro.

PaperPic no lee el texto: eso lo hace tu servidor, con el servicio que prefieras. La foto no sale del navegador hasta que tu código envía el resultado.

Esta función manda la imagen a tu servidor, que la lee y responde con los datos que ha encontrado:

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

En cuanto aparece la foto, la edición empieza ya en blanco y negro, así que al usuario solo le queda enderezar la página y aplicar los cambios:

:::tabs key:framework
== JavaScript

```html
<label>
  Foto del tique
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
  alt: 'El tique que has adjuntado',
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

// El blanco y negro cuenta como un cambio: el usuario puede deshacerlo o pasar a Gris en Limpiar
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Leyendo…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = 'No se ha podido leer el tique'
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

// El blanco y negro cuenta como un cambio: el usuario puede deshacerlo o pasar a Gris en Limpiar
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Leyendo…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = 'No se ha podido leer el tique'
  }
}
</script>

<template>
  <label>
    Foto del tique
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="El tique que has adjuntado"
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

  // El blanco y negro cuenta como un cambio: el usuario puede deshacerlo o pasar a Gris en Limpiar
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Leyendo…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('No se ha podido leer el tique')
    }
  }

  return (
    <>
      <label>
        Foto del tique
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="El tique que has adjuntado"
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

## Notas

- Enderezar es lo que más ayuda al OCR: aplana la página para que las líneas de texto queden rectas y recorta la mesa. Encuentra el papel por sí solo al abrirse, y el usuario solo tiene que revisar las esquinas. `tools` deja fuera Voltear y Ajustar, que un tique casi nunca necesita.
- El blanco y negro elimina las sombras y la luz desigual, que motores de OCR como Tesseract confunden con ruido, y deja un PNG ligero. Eso sí, los modelos de IA también leen el color: si el documento tiene fotos, sellos o un total resaltado, quita `setFinish()` o deja que el usuario elija Gris.
- Los modelos de IA reducen las imágenes grandes antes de leerlas, y muchos cobran según el tamaño. Con 2000 píxeles en el lado más largo, la letra pequeña se sigue leyendo y el envío pesa poco. Consulta los límites de tu modelo o de tu servicio de OCR.
- Si la imagen va a un servicio externo, el usuario puede tapar antes un número de cuenta, una firma o una cara con [Tapar](../guide/tools/redact). Al aplicar los cambios, esas zonas pasan a formar parte de los píxeles, así que el servicio nunca recibe lo que había debajo. Envía siempre el resultado, nunca la imagen original.
- Con un modelo de IA, tu servidor puede pedirle justo los datos que necesita, como el comercio, la fecha y el total, en JSON, y devolver tal cual lo que espera `readReceipt`.
