---
layout: home
title: PaperPic
titleTemplate: 웹을 위한 문서 스캐너 및 이미지 뷰어
description: "웹 앱을 위한 오픈 소스 문서 스캐너 및 이미지 뷰어: 영수증, 청구서 등의 사진을 기울기 보정하고 자르고 정리합니다. JavaScript, Vue, React, Nuxt용."

hero:
  name: Paper<span class="name-accent">Pic</span>
  text: 웹 앱을 위한 오픈 소스 문서 스캐너
  tagline: 사용자는 영수증, 청구서 등 문서 사진의 기울기를 보정하고, 자르고, 정리할 수 있으며, 검토하는 사람은 확대해서 읽을 수 있습니다. JavaScript, Vue, React, Nuxt에서 쓸 수 있고, 여러분의 코드가 보내기 전까지 아무것도 기기를 떠나지 않습니다.
  image:
    src: /logo.webp
    alt: ""
  actions:
    - theme: brand
      text: 시작하기
      link: /ko/guide/getting-started
    - theme: alt
      text: 플레이그라운드
      link: /ko/playground
    - theme: alt
      text: GitHub
      link: https://github.com/paperpic/paperpic

features:
  - icon: { src: /icons/viewer.svg, wrap: true, width: 24, height: 24 }
    title: "뷰어"
    details: "버튼, 휠, 핀치로 확대/축소하고, 이미지를 이동하고, 긴 영수증은 너비에 맞춥니다. 필요하면 읽기 전용으로 쓸 수 있습니다."
    link: /ko/guide/viewer
  - icon: { src: /icons/perspective.svg, wrap: true, width: 24, height: 24 }
    title: "기울기 보정과 자르기"
    details: "비스듬히 찍은 사진을 평평한 페이지로 만듭니다. 비율은 추정하거나 지정할 수 있습니다. 모서리는 뷰어가 찾아 주며, 끌어서 고칠 수 있습니다."
    link: /ko/guide/tools/straighten
  - icon: { src: /icons/contrast.svg, wrap: true, width: 24, height: 24 }
    title: "정리"
    details: "그림자 진 사진을 선명한 흑백으로 바꾸고, 컬러 문서는 밝기와 대비를 조정합니다."
    link: /ko/guide/tools/clean-up
  - icon: { src: /icons/redact.svg, wrap: true, width: 24, height: 24 }
    title: "가리기"
    details: "계좌 번호, 서명, 얼굴 등을 단색 검정이나 흰색으로 덮습니다. 결과에는 그 아래에 있던 내용이 남지 않습니다."
    link: /ko/guide/tools/redact
  - icon: { src: /icons/watermark.svg, wrap: true, width: 24, height: 24 }
    title: "워터마크"
    details: "사본의 용도 같은 문구 한 줄을 이미지 전체에 반복해 넣어, 사본을 다른 용도로 쓰기 어렵게 합니다."
    link: /ko/guide/tools/watermark
  - icon: { src: /icons/download.svg, wrap: true, width: 24, height: 24 }
    title: "원본 해상도"
    details: "적용하면 편집한 이미지를 Blob으로 코드에 넘깁니다. 처리는 Web Worker에서 이루어져 페이지가 계속 반응합니다."
    link: /ko/guide/saving
  - icon: { src: /icons/keyboard.svg, wrap: true, width: 24, height: 24 }
    title: "접근성"
    details: "키보드 단축키, 화살표 키로 움직이는 모서리 핸들, 스크린 리더를 위한 안내."
    link: /ko/guide/accessibility
  - icon: { src: /icons/frameworks.svg, wrap: true, width: 24, height: 24 }
    title: "모든 프레임워크"
    details: "순수 JavaScript용 코어와 Vue, React용 가벼운 래퍼, Nuxt용 모듈. 런타임 의존성이 없고, 스타일을 포함해 gzip 후 40 kB 미만입니다."
    link: /ko/guide/getting-started

comparison:
  before: /home-before.webp
  after: /home-after.webp
  label: "사진과 결과 비교하기"
  beforeLabel: "사진"
  afterLabel: "PaperPic"
  beforeAlt: "탁자 위 영수증을 비스듬히 찍은 사진으로, 일부가 그림자에 가려져 있습니다"
  afterAlt: "같은 영수증을 기울기 보정하고 흑백으로 정리한 결과"
---

## 몇 줄로 시작하기

프레임워크에 맞는 패키지를 설치하고, 컨테이너에 높이를 주고, `apply` 이벤트를 처리하세요.

:::tabs key:framework
== JavaScript

```sh
npm install @paperpic/core
```

```ts
import { PaperPic } from '@paperpic/core'
import '@paperpic/core/style.css'

const pic = new PaperPic(document.querySelector<HTMLElement>('#viewer')!, { src: '/receipt.jpg', alt: '영수증' })
pic.on('apply', ({ blob }) => upload(blob))
```

== Vue

```sh
npm install @paperpic/vue
```

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import '@paperpic/vue/style.css'
</script>

<template>
  <PaperPic src="/receipt.jpg" alt="영수증" @apply="({ blob }) => upload(blob)" />
</template>
```

== React

```sh
npm install @paperpic/react
```

```tsx
import { PaperPic } from '@paperpic/react'
import '@paperpic/react/style.css'

export function Receipt() {
  return <PaperPic src="/receipt.jpg" alt="영수증" onApply={({ blob }) => upload(blob)} />
}
```

:::

Nuxt에서는 [`@paperpic/nuxt`](./reference/nuxt)를 설치하고 `modules`에 추가하세요. 그러면 템플릿에서 아무것도 가져오지 않고 `<PaperPic>`을 쓸 수 있습니다.

설치와 각 단계는 [시작하기](./guide/getting-started)에서 설명합니다.
