---
title: Nuxt
description: Nuxt 4용 PaperPic 모듈이 Vue 컴포넌트와 스타일시트를 설정해, 템플릿에서 아무것도 가져오지 않고 뷰어를 쓰게 하는 방법.
---

# Nuxt

`@paperpic/nuxt`는 Nuxt 4용 모듈입니다. [`@paperpic/vue`](./vue)의 `PaperPic` 컴포넌트를 등록하고 스타일시트를 앱에 추가하므로, 템플릿에서 아무것도 가져오지 않고 뷰어를 쓸 수 있습니다.

## 설치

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

그다음 `nuxt.config.ts`에 모듈을 추가합니다.

```ts
export default defineNuxtConfig({
  modules: ['@paperpic/nuxt'],
})
```

`@paperpic/vue`는 모듈과 함께 설치되므로 따로 설치할 필요가 없습니다.

## 사용법

```vue
<script setup lang="ts">
import type { ExportedImage } from '@paperpic/nuxt'

function upload({ blob }: ExportedImage) {
  // 편집한 이미지를 서버로 보냅니다
}
</script>

<template>
  <div style="height: 480px">
    <PaperPic src="/receipt.jpg" alt="A receipt" @apply="upload" />
  </div>
</template>
```

컴포넌트는 부모 요소를 가득 채우므로 부모 요소에 높이를 지정하세요. `@paperpic/vue`가 내보내는 것과 같은 컴포넌트이므로, props, 이벤트, 메서드는 [Vue](./vue) 페이지에서 설명합니다.

이 문서의 Vue 예제는 Nuxt에서도 동작합니다. `@paperpic/vue`에서 컴포넌트와 `style.css`를 가져오는 줄은 지우고, 타입은 `@paperpic/nuxt`에서 가져오세요. 테스트도 조금 달라지며, [테스트](../guide/testing#nuxt) 페이지에서 설명합니다.

## 지연 로딩 {#lazy}

Nuxt는 이 컴포넌트를 `<LazyPaperPic>`으로도 등록합니다. `<LazyPaperPic>`은 사용자가 대화상자를 열 때처럼 처음 렌더링될 때 뷰어 코드를 내려받으므로, 뷰어를 바로 보여 주지 않는 페이지는 더 적은 코드를 불러옵니다. 스타일시트는 앱의 일부라서 뷰어가 나타날 때 이미 준비되어 있습니다.

## 타입 {#types}

`@paperpic/nuxt`는 `@paperpic/vue`의 모든 타입을 내보내므로, `import type { PaperPicInstance } from '@paperpic/nuxt'`처럼 타입은 여기서 가져옵니다. 각 타입에 무엇이 들어 있는지는 [타입](./types) 페이지에서 볼 수 있습니다.

## 서버 사이드 렌더링

컴포넌트는 서버에서 빈 요소를 렌더링하고, 마운트될 때 브라우저에서 뷰어를 만듭니다. 그래서 `<ClientOnly>`로 감쌀 필요가 없습니다.

## 옵션

이 모듈에는 아직 자체 옵션이 없습니다. 뷰어마다 Vue에서처럼 컴포넌트의 props로 설정합니다.
