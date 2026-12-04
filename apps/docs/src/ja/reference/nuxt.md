---
title: Nuxt
description: Nuxt 4 用の PaperPic モジュールが Vue コンポーネントとスタイルシートをどう組み込み、テンプレートでインポートなしにビューアーを使えるようにするか。
---

# Nuxt

`@paperpic/nuxt` は Nuxt 4 用のモジュールです。[`@paperpic/vue`](./vue) の `PaperPic` コンポーネントを登録し、そのスタイルシートをアプリに追加するので、テンプレートでは何もインポートせずにビューアーを使えます。

## インストール

::: code-group

```sh [npm]
npm install @paperpic/nuxt
```

```sh [pnpm]
pnpm add @paperpic/nuxt
```

```sh [yarn]
yarn add @paperpic/nuxt
```

```sh [bun]
bun add @paperpic/nuxt
```

:::

次に、モジュールを `nuxt.config.ts` に追加します。

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue` はモジュールと一緒にインストールされるため、自分でインストールする必要はありません。

## 使い方

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // 編集した画像をサーバーに送ります
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

コンポーネントは親要素いっぱいに広がるため、親要素に高さを指定してください。`@paperpic/vue` がエクスポートしているものと同じコンポーネントなので、props、イベント、メソッドは [Vue](./vue) のページで説明しています。

このドキュメントの Vue の例は Nuxt でも動きます。`@paperpic/vue` からコンポーネントと `style.css` をインポートしている行を削除し、型は `@paperpic/nuxt` からインポートしてください。テストも少し変わります。[テスト](../guide/testing#nuxt)のページを参照してください。

## 遅延読み込み {#lazy}

Nuxt はこのコンポーネントを `<LazyPaperPic>` としても登録します。`<LazyPaperPic>` は、ユーザーがダイアログを開いたときなど、初めて描画されるときにビューアーのコードをダウンロードします。そのため、ビューアーをすぐに表示しないページでは読み込むコードが少なくなります。スタイルシートはアプリの一部なので、ビューアーが表示される時点ですでに読み込まれています。

## 型 {#types}

`@paperpic/nuxt` は `@paperpic/vue` のすべての型をエクスポートしているので、`import type { PaperPicInstance } from '@paperpic/nuxt'` のように型は `@paperpic/nuxt` からインポートします。それぞれの型の中身は[型](./types)のページで確認できます。

## サーバーサイドレンダリング

コンポーネントはサーバーでは空の要素を描画し、マウント時にブラウザーでビューアーを作成します。そのため、`<ClientOnly>` で囲む必要はありません。

## オプション

このモジュールには、まだ独自のオプションはありません。各ビューアーは、Vue と同じようにコンポーネントの props で設定します。
