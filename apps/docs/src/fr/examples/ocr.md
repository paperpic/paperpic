---
title: Préparer des documents pour l’OCR et l’IA
description: "Exemple complet : redresser un ticket de caisse et le passer en noir et blanc dans PaperPic avant que votre serveur le lise par OCR ou avec un modèle d’IA."
---

# Préparer des documents pour l’OCR et l’IA

Les applications qui lisent des tickets de caisse et des factures envoient généralement la photo à un OCR, comme Tesseract ou un service cloud, ou à un modèle d’IA capable de lire des images. Or les vraies photos leur compliquent la vie : prises de biais, avec des ombres et la moitié de la table autour du papier. L’OCR saute des mots, et le modèle se laisse distraire par l’arrière-plan. Dans cet exemple, l’utilisateur redresse et recadre la page avant l’envoi, et l’image part en noir et blanc.

PaperPic ne lit pas le texte : c’est le travail de votre serveur, avec le service de votre choix. La photo ne quitte pas le navigateur tant que votre code n’a pas envoyé le résultat.

Cette fonction envoie l’image à votre serveur, qui la lit et renvoie les champs qu’il a trouvés :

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

La modification démarre en noir et blanc dès que la photo s’affiche, si bien que l’utilisateur n’a plus qu’à redresser la page et à appliquer les modifications :

:::tabs key:framework
== JavaScript

```html
<label>
  Photo du ticket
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
  alt: 'Le ticket que vous avez joint',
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

// Le noir et blanc compte comme une modification : l’utilisateur peut l’annuler ou choisir Gris dans Nettoyer
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Lecture…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant} : ${total}`
  }
  catch {
    status.textContent = 'Le ticket n’a pas pu être lu'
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

// Le noir et blanc compte comme une modification : l’utilisateur peut l’annuler ou choisir Gris dans Nettoyer
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Lecture…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant} : ${total}`
  }
  catch {
    status.value = 'Le ticket n’a pas pu être lu'
  }
}
</script>

<template>
  <label>
    Photo du ticket
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="Le ticket que vous avez joint"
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

  // Le noir et blanc compte comme une modification : l’utilisateur peut l’annuler ou choisir Gris dans Nettoyer
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Lecture…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant} : ${total}`)
    }
    catch {
      setStatus('Le ticket n’a pas pu être lu')
    }
  }

  return (
    <>
      <label>
        Photo du ticket
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="Le ticket que vous avez joint"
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

## Remarques

- C’est Redresser qui aide le plus l’OCR : l’outil remet la page à plat pour que les lignes de texte soient droites, et coupe la table. Il trouve le papier tout seul à l’ouverture, et l’utilisateur n’a qu’à vérifier les coins. `tools` laisse de côté Retourner et Ajuster, dont un ticket n’a presque jamais besoin.
- Le noir et blanc supprime les ombres et la lumière inégale, que les moteurs d’OCR comme Tesseract prennent pour du bruit, et produit un PNG léger. Mais les modèles d’IA lisent aussi les couleurs : si le document contient des photos, des tampons ou un total surligné, retirez `setFinish()` ou laissez l’utilisateur choisir Gris.
- Les modèles d’IA réduisent les grandes images avant de les lire, et beaucoup facturent selon la taille. Avec 2000 pixels sur le plus grand côté, les petits caractères restent lisibles et l’envoi reste léger. Vérifiez les limites de votre modèle ou de votre service d’OCR.
- Si l’image part vers un service externe, l’utilisateur peut d’abord cacher un numéro de compte, une signature ou un visage avec [Masquer](../guide/tools/redact). Quand il applique les modifications, ces zones sont inscrites dans les pixels : le service ne reçoit jamais ce qu’il y avait dessous. Envoyez toujours le résultat, jamais l’image source.
- Avec un modèle d’IA, votre serveur peut demander exactement les champs dont il a besoin, comme le commerçant, la date et le total, au format JSON, et renvoyer tel quel ce qu’attend `readReceipt`.
