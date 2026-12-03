---
title: OCR과 AI를 위한 문서 준비
description: 영수증을 PaperPic에서 기울기 보정하고 흑백으로 바꾼 뒤, 서버가 OCR이나 AI 모델로 읽게 하는 완전한 예제입니다.
---

# OCR과 AI를 위한 문서 준비

영수증과 청구서를 읽는 앱은 보통 사진을 Tesseract나 클라우드 서비스 같은 OCR, 또는 이미지를 읽을 수 있는 AI 모델에 보냅니다. 그런데 실제 사진은 비스듬히 찍혀 있고, 그림자가 지고, 종이 주변에 책상이 반쯤 보이기 일쑤입니다. 그러면 OCR은 글자를 빠뜨리고, 모델은 배경에 정신을 팝니다. 이 예제에서는 보내기 전에 사용자가 페이지의 기울기를 보정하고 잘라 내며, 이미지는 흑백으로 나갑니다.

PaperPic은 글자를 읽지 않습니다. 읽는 일은 서버가 원하는 서비스로 합니다. 사진은 코드가 결과를 보내기 전까지 브라우저 밖으로 나가지 않습니다.

다음 함수는 이미지를 서버로 보내고, 서버는 이미지를 읽어 찾은 항목을 돌려줍니다.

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

사진이 화면에 나오는 순간 편집이 이미 흑백으로 시작되므로, 사용자는 페이지 기울기를 보정하고 변경 사항을 적용하기만 하면 됩니다.

:::tabs key:framework
== JavaScript

```html
<label>
  영수증 사진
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
  alt: '첨부한 영수증',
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

// 흑백은 변경 한 번으로 처리되므로, 사용자가 실행 취소하거나 정리에서 회색으로 바꿀 수 있다
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = '읽는 중…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}: ${total}`
  }
  catch {
    status.textContent = '영수증을 읽지 못했습니다'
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

// 흑백은 변경 한 번으로 처리되므로, 사용자가 실행 취소하거나 정리에서 회색으로 바꿀 수 있다
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = '읽는 중…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}: ${total}`
  }
  catch {
    status.value = '영수증을 읽지 못했습니다'
  }
}
</script>

<template>
  <label>
    영수증 사진
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="첨부한 영수증"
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

  // 흑백은 변경 한 번으로 처리되므로, 사용자가 실행 취소하거나 정리에서 회색으로 바꿀 수 있다
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('읽는 중…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}: ${total}`)
    }
    catch {
      setStatus('영수증을 읽지 못했습니다')
    }
  }

  return (
    <>
      <label>
        영수증 사진
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="첨부한 영수증"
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

## 참고

- OCR에 가장 큰 도움이 되는 것은 기울기 보정입니다. 페이지를 평평하게 펴서 글자 줄을 반듯하게 맞추고, 책상 부분을 잘라 냅니다. 열릴 때 종이를 스스로 찾으므로 사용자는 모서리만 확인하면 됩니다. `tools`에서는 영수증에 거의 쓸 일이 없는 뒤집기와 조정을 뺐습니다.
- 흑백으로 바꾸면 그림자와 고르지 않은 빛이 사라집니다. Tesseract 같은 OCR 엔진은 이를 잡음으로 받아들이기 때문에 읽기가 쉬워지고, PNG 크기도 작아집니다. 다만 AI 모델은 색도 읽습니다. 사진, 도장, 형광펜으로 표시한 합계가 있는 문서라면 `setFinish()`를 빼거나 사용자가 회색을 고르게 하세요.
- AI 모델은 큰 이미지를 줄인 다음 읽고, 상당수는 이미지 크기에 따라 요금을 매깁니다. 긴 변을 2000픽셀로 맞추면 작은 글씨도 읽히고 업로드도 가볍습니다. 사용하는 모델이나 OCR 서비스의 제한도 확인하세요.
- 이미지를 외부 서비스로 보내기 전에, 사용자는 [가리기](../guide/tools/redact)로 계좌 번호, 서명, 얼굴 등을 덮을 수 있습니다. 변경 사항을 적용하면 가린 영역이 픽셀에 그대로 기록되므로, 그 아래 있던 내용은 서비스에 전달되지 않습니다. 항상 결과를 보내고, 원본 이미지는 보내지 마세요.
- AI 모델을 쓴다면 서버에서 가게 이름, 날짜, 합계처럼 필요한 항목만 JSON으로 달라고 요청할 수 있습니다. 그러면 `readReceipt`가 기대하는 형태 그대로 돌려줄 수 있습니다.
