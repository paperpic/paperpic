---
title: Подготовка документов для OCR и ИИ
description: "Полный пример: выровнять чек и сделать его чёрно-белым в PaperPic, прежде чем ваш сервер прочитает его через OCR или модель ИИ."
---

# Подготовка документов для OCR и ИИ

Приложения, которые читают чеки и счета, обычно отправляют фото в OCR, например Tesseract или облачный сервис, или в модель ИИ, которая умеет читать изображения. Но с настоящими фото обоим тяжело: снимок сделан под углом, на нём тени, а вокруг бумаги видна половина стола. OCR пропускает слова, а модель отвлекается на фон. В этом примере пользователь сначала выравнивает и обрезает страницу, а изображение уходит чёрно-белым.

PaperPic не читает текст — это делает ваш сервер с тем сервисом, который вы выберете. Фото не покидает браузер, пока ваш код не отправит результат.

Эта функция отправляет изображение на ваш сервер, а он читает его и возвращает найденные поля:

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

Как только фото появляется на экране, редактирование уже идёт в чёрно-белом режиме, и пользователю остаётся выровнять страницу и применить изменения:

:::tabs key:framework
== JavaScript

```html
<label>
  Фото чека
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
  alt: 'Чек, который вы прикрепили',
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

// Чёрно-белый режим считается одним изменением: его можно отменить или выбрать «Серый» в «Очистить»
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = 'Чтение…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = 'Не удалось прочитать чек'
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

// Чёрно-белый режим считается одним изменением: его можно отменить или выбрать «Серый» в «Очистить»
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = 'Чтение…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = 'Не удалось прочитать чек'
  }
}
</script>

<template>
  <label>
    Фото чека
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="Чек, который вы прикрепили"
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

  // Чёрно-белый режим считается одним изменением: его можно отменить или выбрать «Серый» в «Очистить»
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('Чтение…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('Не удалось прочитать чек')
    }
  }

  return (
    <>
      <label>
        Фото чека
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="Чек, который вы прикрепили"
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

## Примечания

- Больше всего OCR помогает «Выровнять»: инструмент распрямляет страницу, чтобы строки текста шли ровно, и отрезает стол. Бумагу он находит сам при открытии, а пользователю остаётся проверить углы. В `tools` нет «Отразить» и «Настроить» — для чека они почти никогда не нужны.
- Чёрно-белый режим убирает тени и неровный свет, которые OCR-движки вроде Tesseract принимают за шум, и даёт лёгкий PNG. Но модели ИИ читают и цвет: если в документе есть фото, печати или выделенная сумма, уберите `setFinish()` или дайте пользователю выбрать «Серый».
- Модели ИИ уменьшают большие изображения перед чтением, и многие берут плату в зависимости от размера. При 2000 пикселях по длинной стороне мелкий шрифт остаётся читаемым, а загрузка — лёгкой. Проверьте ограничения своей модели или сервиса OCR.
- Если изображение уходит во внешний сервис, пользователь может заранее закрыть номер банковского счёта, подпись или лицо инструментом [«Закрасить»](../guide/tools/redact). При применении изменений эти области записываются прямо в пиксели, так что сервис никогда не получит то, что было под ними. Всегда отправляйте результат, а не исходное изображение.
- С моделью ИИ ваш сервер может запросить ровно те поля, которые ему нужны, например продавца, дату и сумму, в формате JSON, и сразу вернуть то, чего ждёт `readReceipt`.
