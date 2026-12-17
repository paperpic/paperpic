---
title: 편집
description: PaperPic 편집 모드가 ‘편집’ 버튼부터 ‘적용’까지 어떻게 동작하는지, 도구, 실행 취소와 다시 실행, 미리보기, 코드가 받는 이벤트와 함께 설명합니다.
---

# 편집

문서 사진은 저장할 만해지기 전에 보통 몇 가지 손질이 필요합니다. 편집 모드는 이를 한데 모읍니다. 사용자는 변경하고, 확인하고, 한 번에 적용합니다. [플레이그라운드](../playground)에서 편집 모드 전체를 써 볼 수 있습니다.

## 편집 흐름

1. 사용자가 도구 모음의 연필, ‘편집’을 누릅니다. 이미지를 가리지 않도록 도구 모음이 숨겨지고, 뷰어 아래쪽에 편집 바가 나타납니다.
2. ‘왼쪽으로 회전’과 ‘뒤집기’는 바로 변경을 더합니다. 다른 도구는 편집 바에 패널을 열고, ‘완료’를 누르면 거기서 고른 내용이 변경 하나로 더해집니다. ‘실행 취소’와 ‘다시 실행’으로 변경 사이를 오갑니다.
3. ‘적용’을 누르면 결과가 계산되고 보기 모드로 돌아갑니다. ‘취소’를 누르면 마지막 적용 이후의 변경을 버리며, 변경이 있으면 먼저 묻습니다.

‘적용’을 누르기 전에는 이미지가 바뀌지 않습니다. 그때까지 변경은 목록으로 남고, 뷰어가 미리보기를 보여 줍니다.

좁은 뷰어에서 편집 바는 두 줄입니다. 위 줄에는 도구나 열린 도구의 패널이, 아래 줄에는 왼쪽에 ‘취소’, 오른쪽에 ‘적용’ 또는 ‘완료’가 있습니다. 너비가 38rem 이상이면 모두 한 줄에 들어갑니다. 어느 경우든 도구를 열어도 바의 높이가 그대로라서 이미지가 움직이지 않습니다. ‘조정’, ‘정리’, ‘워터마크’는 설정이 적용되는 동안 점으로 표시됩니다.

## 도구

| 도구                                       | 하는 일                                              | Id            |
| ------------------------------------------ | ---------------------------------------------------- | ------------- |
| [‘자르기’](./tools/crop)                   | 네 모서리 안쪽 부분만 남깁니다                       | `crop`        |
| [‘기울기 보정’](./tools/straighten)        | 비스듬히 찍은 사진을 평평한 페이지로 만듭니다        | `perspective` |
| [‘왼쪽으로 회전’](./tools/rotate-and-flip) | 이미지를 왼쪽으로 90도 회전합니다                    | `rotate`      |
| [‘뒤집기’](./tools/rotate-and-flip)        | 이미지를 좌우로 뒤집습니다                           | `flip`        |
| [‘조정’](./tools/adjust)                   | 밝기와 대비를 바꿉니다                               | `adjust`      |
| [‘정리’](./tools/clean-up)                 | 문서를 회색이나 그림자 없는 선명한 흑백으로 만듭니다 | `finish`      |
| [‘가리기’](./tools/redact)                 | 영역을 단색 검정이나 흰색으로 덮습니다               | `redact`      |
| [‘워터마크’](./tools/watermark)            | 문구 한 줄을 이미지 전체에 반복해 넣습니다           | `watermark`   |

[`tools`](../reference/options#tools) 옵션으로 편집 바에 보일 도구를 고릅니다.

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

‘자르기’, ‘기울기 보정’, ‘가리기’, ‘조정’, ‘정리’, ‘워터마크’는 도구 대신 패널을 엽니다. 그중 하나가 열려 있는 동안 다른 도구, ‘실행 취소’, ‘다시 실행’, ‘적용’은 사용할 수 없습니다. ‘완료’ 또는 `Enter`를 누르면 도구에서 고른 내용이 변경에 더해지고, ‘이 도구 취소’ 또는 `Esc`를 누르면 버려집니다.

패널 안에서는 이미지가 ‘정리’와 워터마크까지 포함해 결과대로 보입니다. ‘자르기’와 ‘기울기 보정’은 워터마크 없이 보여 줍니다. 워터마크는 이 도구들이 남긴 이미지에 맞춰 다시 배치되기 때문입니다. 또 ‘기울기 보정’은 종이 가장자리가 보이도록 흑백 없이 사진을 보여 줍니다.

## 미리보기와 적용 {#apply}

편집하는 동안 뷰어는 약 2메가픽셀 크기의 이미지 사본으로 변경을 미리 보여 주므로, 큰 사진에서도 빠르게 동작합니다. 크게 확대하면 미리보기가 결과보다 흐리게 보입니다. 적용할 때는 모든 변경이 원본 해상도나 [`maxOutputSize`](../reference/options#maxoutputsize)로 Web Worker에서 계산됩니다.

적용은 중단할 수 없습니다. 진행하는 동안 컨트롤을 잠그고 메시지를 보여 줍니다. 그다음 결과가 화면의 이미지를 대신하고, 뷰어는 보기 모드로 돌아갑니다. 적용에 실패하면 사용자가 다시 시도할 수 있도록 편집이 열린 채로 남습니다.

기록은 적용한 뒤에도 남습니다. 사용자가 ‘편집’을 다시 누르면 같은 변경이 돌아오고, ‘실행 취소’를 누르면 적용 이전의 변경까지, 원본이 나올 때까지 되돌릴 수 있습니다. 무언가 바뀌면 ‘적용’을 다시 누를 수 있고, ‘취소’를 누르면 마지막으로 적용한 상태로 돌아갑니다. 모든 결과는 원본에서 계산되므로, 코드에는 마지막 결과만 있으면 됩니다. 매번 결과에서 편집을 시작하려면 [`keepHistory: false`](../reference/options#keephistory)를 설정하세요.

## 코드가 받는 것

| 이벤트   | 시점                                                             |
| -------- | ---------------------------------------------------------------- |
| `apply`  | 결과가 준비되면, `{ blob, width, height, type }`과 함께          |
| `change` | 사용자나 메서드가 [상태](../reference/state)를 바꿀 때마다       |
| `error`  | 이미지를 불러오지 못하거나, 편집을 표시하거나 적용하지 못했을 때 |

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

## 변경이 버려지는 경우

- 사용자가 확인한 뒤의 ‘취소’, 또는 묻지 않는 [`cancel()`](../reference/methods#cancel).
- 편집 중의 새 `src`, 또는 [`reload()`](../reference/methods#reload).
- 편집 중의 `editable` 변경.
- 한 번 적용한 뒤, 편집 중에 [`keepHistory`](../reference/options#keephistory)를 끄는 것.

적용한 뒤 같은 `src`를 다시 전달해도 아무 일도 일어나지 않으므로 결과가 화면에 그대로 남습니다. [`reload()`](../reference/methods#reload)는 원본을 되돌리고 기록을 지웁니다.

## 키보드

뷰어에 포커스가 있으면 실행 취소, 다시 실행, 확인, 취소를 키로 할 수 있습니다. 모든 키는 [접근성](./accessibility#keyboard)에 있습니다.
