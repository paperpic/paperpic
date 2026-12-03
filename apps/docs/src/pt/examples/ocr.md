---
title: Preparar documentos para OCR e IA
description: "Exemplo completo: endireite um recibo e deixe-o em preto e branco no PaperPic antes que o seu servidor o leia com OCR ou com um modelo de IA."
---

# Preparar documentos para OCR e IA

Apps que leem recibos e faturas costumam mandar a foto para um OCR, como o Tesseract ou um serviço na nuvem, ou para um modelo de IA que lê imagens. Só que os dois se atrapalham com fotos reais: tiradas de lado, com sombras e metade da mesa em volta do papel. O OCR pula palavras, e o modelo se perde no fundo. Neste exemplo, o usuário endireita e recorta a página antes do envio, e a imagem segue em preto e branco.

O PaperPic não lê o texto: quem faz isso é o seu servidor, com o serviço que você preferir. A foto só sai do navegador quando o seu código envia o resultado.

Esta função manda a imagem para o seu servidor, que a lê e responde com os campos que encontrou:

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

Assim que a foto aparece, a edição já começa em preto e branco, e o usuário só precisa endireitar a página e aplicar as alterações:

:::tabs key:framework
== JavaScript

```html
<label>
  Foto do recibo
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
  alt: 'O recibo que você anexou',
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

// O preto e branco conta como uma alteração: o usuário pode desfazer ou escolher Cinza em Limpar
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Lendo…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = 'Não foi possível ler o recibo'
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

// O preto e branco conta como uma alteração: o usuário pode desfazer ou escolher Cinza em Limpar
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Lendo…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = 'Não foi possível ler o recibo'
  }
}
</script>

<template>
  <label>
    Foto do recibo
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="O recibo que você anexou"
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

  // O preto e branco conta como uma alteração: o usuário pode desfazer ou escolher Cinza em Limpar
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Lendo…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('Não foi possível ler o recibo')
    }
  }

  return (
    <>
      <label>
        Foto do recibo
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="O recibo que você anexou"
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

## Observações

- O que mais ajuda o OCR é Endireitar: a ferramenta deixa a página plana, para as linhas de texto ficarem retas, e corta a mesa fora. Ela encontra o papel sozinha ao abrir, e o usuário só confere os cantos. `tools` deixa de fora Espelhar e Ajustar, de que um recibo quase nunca precisa.
- O preto e branco tira sombras e luz irregular, que motores de OCR como o Tesseract confundem com ruído, e gera um PNG leve. Mas modelos de IA também leem cores: se o documento tiver fotos, carimbos ou um total destacado, tire o `setFinish()` ou deixe o usuário escolher Cinza.
- Modelos de IA reduzem imagens grandes antes de lê-las, e muitos cobram pelo tamanho. Com 2000 pixels no lado maior, a letra miúda continua legível e o envio fica leve. Confira os limites do seu modelo ou serviço de OCR.
- Se a imagem for para um serviço externo, o usuário pode antes cobrir um número de conta, uma assinatura ou um rosto com [Ocultar](../guide/tools/redact). Ao aplicar as alterações, essas áreas passam a fazer parte dos pixels, então o serviço nunca recebe o que estava embaixo. Envie sempre o resultado, nunca a imagem original.
- Com um modelo de IA, o seu servidor pode pedir exatamente os campos de que precisa, como estabelecimento, data e total, em JSON, e devolver direto o que `readReceipt` espera.
