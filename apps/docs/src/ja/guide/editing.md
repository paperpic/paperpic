---
title: 編集
description: PaperPic の編集モードの仕組みを、「編集」ボタンから「適用」まで、ツール、元に戻すとやり直す、プレビュー、コードが受け取るイベントとともに説明します。
---

# 編集

文書の写真は、保存する前にいくつか手直しが必要なことがほとんどです。編集モードはそれをひとまとめにします。ユーザーは変更を加え、確認し、まとめて適用します。[プレイグラウンド](../playground)で編集モード全体を試せます。

## 編集の流れ

1. ユーザーがツールバーの鉛筆、「編集」を押します。ツールバーは画像を隠さないように非表示になり、ビューアーの下部に編集バーが表示されます。
2. 「左に回転」と「反転」はすぐに変更を加えます。ほかのツールは編集バーにパネルを開き、そこで選んだ内容を「完了」で 1 つの変更として加えます。「元に戻す」と「やり直す」で変更をさかのぼったり進めたりできます。
3. 「適用」を押すと結果が計算され、表示モードに戻ります。「キャンセル」を押すと前回の適用以降の変更が破棄されます。変更がある場合は先に確認します。

「適用」を押すまで画像は変わりません。それまでの変更は一覧として保持され、ビューアーがプレビューを表示します。

幅の狭いビューアーでは、編集バーは 2 行です。上の行にはツールか開いているツールのパネル、下の行には左に「キャンセル」、右に「適用」または「完了」が並びます。幅 38rem 以上では、すべてが 1 行に収まります。どちらの場合も、ツールを開いてもバーの高さは変わらないので、画像の位置も変わりません。「調整」「クリーンアップ」「透かし」は、設定が有効な間ドットで示されます。

## ツール

| ツール                                  | 動作                                                 | Id            |
| --------------------------------------- | ---------------------------------------------------- | ------------- |
| [「切り抜き」](./tools/crop)            | 4 つの角の内側だけを残します                         | `crop`        |
| [「傾き補正」](./tools/straighten)      | 斜めから撮った写真を平らなページにします             | `perspective` |
| [「左に回転」](./tools/rotate-and-flip) | 画像を左に 90 度回転します                           | `rotate`      |
| [「反転」](./tools/rotate-and-flip)     | 画像を左右に反転します                               | `flip`        |
| [「調整」](./tools/adjust)              | 明るさとコントラストを変えます                       | `adjust`      |
| [「クリーンアップ」](./tools/clean-up)  | 文書をグレー、または影のないくっきりした白黒にします | `finish`      |
| [「塗りつぶし」](./tools/redact)        | 領域を黒または白で完全に覆います                     | `redact`      |
| [「透かし」](./tools/watermark)         | 1 行の文字を画像全体に繰り返し入れます               | `watermark`   |

[`tools`](../reference/options#tools) オプションで、編集バーに表示するツールを選べます。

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

「切り抜き」「傾き補正」「塗りつぶし」「調整」「クリーンアップ」「透かし」はツールの代わりにパネルを開きます。どれかが開いている間、ほかのツール、「元に戻す」「やり直す」「適用」は使えません。「完了」または `Enter` でツールで選んだ内容が変更に加わり、「このツールをキャンセル」または `Esc` で破棄されます。

パネルの中では、画像は「クリーンアップ」や透かしも含めて結果どおりに表示されます。「切り抜き」と「傾き補正」は透かしなしで表示します。透かしは、これらのツールが残す画像に合わせて配置し直されるからです。さらに「傾き補正」は、紙の端が見えるように白黒なしの写真を表示します。

## プレビューと適用 {#apply}

編集中、ビューアーは約 2 メガピクセルの画像のコピーで変更をプレビューするため、大きな写真でも速く動きます。拡大すると、プレビューは結果よりもぼやけて見えます。適用時には、すべての変更がフル解像度、または [`maxOutputSize`](../reference/options#maxoutputsize) で、Web Worker の中で計算されます。

適用は中断できません。実行中は操作がロックされ、メッセージが表示されます。そのあと結果が表示中の画像と置き換わり、ビューアーは表示モードに戻ります。適用に失敗した場合は、ユーザーがやり直せるよう編集は開いたままです。

履歴は適用のあとも残ります。ユーザーがもう一度「編集」を押すと同じ変更が戻り、「元に戻す」を押せば適用より前の変更も、元の画像まで取り消せます。何かが変わると「適用」を再び押せるようになり、「キャンセル」を押すと前回の適用の状態に戻ります。どの結果も元の画像から計算されるため、コードで扱うのは最後の結果だけで十分です。編集を毎回結果から始めるには、[`keepHistory: false`](../reference/options#keephistory) を指定します。

## コードが受け取るもの

| イベント | タイミング                                                   |
| -------- | ------------------------------------------------------------ |
| `apply`  | 結果ができたときに、`{ blob, width, height, type }` とともに |
| `change` | ユーザーかメソッドが[状態](../reference/state)を変えるたびに |
| `error`  | 画像を読み込めないとき、または編集を表示も適用もできないとき |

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

## 変更が破棄される場合

- ユーザーが確認したあとの「キャンセル」、または確認しない [`cancel()`](../reference/methods#cancel)。
- 編集中の新しい `src`、または [`reload()`](../reference/methods#reload)。
- 編集中の `editable` の変更。
- 一度適用したあと、編集中に [`keepHistory`](../reference/options#keephistory) をオフにすること。

適用のあとに同じ `src` をもう一度渡しても何も起きないため、結果は表示されたままです。元画像に戻して履歴を消すには [`reload()`](../reference/methods#reload) を使います。

## キーボード

ビューアーにフォーカスがあるとき、元に戻す、やり直す、確定、キャンセルをキーで操作できます。すべてのキーは[アクセシビリティ](./accessibility#keyboard)にあります。
