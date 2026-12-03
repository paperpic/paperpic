---
title: OCR と AI のための文書の準備
description: レシートを PaperPic で傾き補正して白黒にし、それからサーバーが OCR や AI モデルで読み取る完全な例です。
---

# OCR と AI のための文書の準備

レシートや請求書を読み取るアプリでは、写真を Tesseract やクラウドサービスなどの OCR、または画像を読める AI モデルに渡すのが一般的です。ところが実際の写真は、斜めから撮られていたり、影が落ちていたり、紙の周りに机が半分写り込んでいたりします。これでは OCR は文字を読み落とし、モデルは背景に気を取られます。この例では、送る前にユーザーがページの傾きを補正して切り抜き、画像は白黒で送られます。

PaperPic 自体は文字を読みません。読むのはサーバーで、使うサービスは自由に選べます。写真は、コードが結果を送るまでブラウザーから出ません。

次の関数は画像をサーバーに送ります。サーバーは画像を読み取り、見つけた項目を返します。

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

写真が表示された時点で、編集は白黒の状態で始まります。ユーザーはページの傾きを補正して、変更を適用するだけです。

:::tabs key:framework
== JavaScript

```html
<label>
  レシートの写真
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
  alt: '添付したレシート',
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

// 白黒は 1 回の変更として扱われるので、元に戻すことも、クリーンアップでグレーに変えることもできる
pic.on('load', () => {
  pic.edit()
  pic.setFinish({ mode: 'mono' })
})

pic.on('apply', async ({ blob, type }) => {
  status.textContent = '読み取り中…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.textContent = `${merchant}：${total}`
  }
  catch {
    status.textContent = 'レシートを読み取れませんでした'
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

// 白黒は 1 回の変更として扱われるので、元に戻すことも、クリーンアップでグレーに変えることもできる
function start() {
  pic.value?.instance?.edit()
  pic.value?.instance?.setFinish({ mode: 'mono' })
}

async function read({ blob, type }: ExportedImage) {
  status.value = '読み取り中…'
  try {
    const { merchant, total } = await readReceipt(blob, type)
    status.value = `${merchant}：${total}`
  }
  catch {
    status.value = 'レシートを読み取れませんでした'
  }
}
</script>

<template>
  <label>
    レシートの写真
    <input type="file" accept="image/*" capture="environment" @change="choose">
  </label>
  <div v-if="photo" style="height: 480px">
    <PaperPic
      ref="pic"
      :src="photo"
      alt="添付したレシート"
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

  // 白黒は 1 回の変更として扱われるので、元に戻すことも、クリーンアップでグレーに変えることもできる
  function start() {
    picRef.current?.edit()
    picRef.current?.setFinish({ mode: 'mono' })
  }

  async function read({ blob, type }: ExportedImage) {
    setStatus('読み取り中…')
    try {
      const { merchant, total } = await readReceipt(blob, type)
      setStatus(`${merchant}：${total}`)
    }
    catch {
      setStatus('レシートを読み取れませんでした')
    }
  }

  return (
    <>
      <label>
        レシートの写真
        <input type="file" accept="image/*" capture="environment" onChange={event => choose(event.target)} />
      </label>
      {photo && (
        <div style={{ height: 480 }}>
          <PaperPic
            ref={picRef}
            src={photo}
            alt="添付したレシート"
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

## 補足

- OCR にいちばん効くのは傾き補正です。ページを平らにして文字の行をまっすぐにそろえ、机の部分を切り落とします。開いたときに紙を自動で見つけるので、ユーザーは角を確認するだけです。`tools` からは、レシートではまず使わない反転と調整を外しています。
- 白黒にすると、影や光のむらが消えます。Tesseract などの OCR エンジンはこれらをノイズと受け取るので、その分読みやすくなり、PNG も小さくなります。ただし AI モデルは色も読み取ります。写真や印、マーカーを引いた合計がある文書なら、`setFinish()` を外すか、ユーザーにグレーを選んでもらいましょう。
- AI モデルは大きな画像を縮小してから読み、多くは画像の大きさに応じて料金がかかります。長辺 2000 ピクセルなら、小さな文字も読めてアップロードも軽く済みます。使うモデルや OCR サービスの上限も確認してください。
- 外部サービスに送る前に、ユーザーは[塗りつぶし](../guide/tools/redact)で口座番号、署名、顔などを隠せます。変更を適用すると塗りつぶした領域がピクセルに書き込まれるので、その下にあったものがサービスに渡ることはありません。送るのは常に結果で、元画像は送らないでください。
- AI モデルを使う場合は、店名、日付、合計など必要な項目だけを JSON で返すようサーバーから指示できます。そうすれば、`readReceipt` が期待する形のまま返せます。
