---
title: 编辑
description: PaperPic 的编辑模式如何工作，从“编辑”按钮到“应用”，包括工具、撤销和重做、预览以及你的代码收到的事件。
---

# 编辑

文档照片通常需要稍作修整才值得保存。编辑模式把这些修整集中在一起：用户进行修改、检查，然后一次性应用。你可以在[演练场](../playground)中试用完整的编辑模式。

## 编辑流程

1. 用户按下工具栏中的铅笔“编辑”。工具栏随即隐藏，不再遮挡图片，编辑栏出现在查看器底部。
2. “向左旋转”和“翻转”会立即添加一项修改。其他工具会在编辑栏中打开一个面板，按“完成”后，在面板中所做的选择会作为一项修改加入。“撤销”和“重做”在修改之间前后移动。
3. 点击“应用”后，查看器计算结果并回到查看模式。点击“取消”会放弃尚未应用的修改，如果有修改会先请用户确认。

在点击“应用”之前，图片不会改变。在此之前，修改只是一个列表，查看器显示它的预览。

在较窄的查看器中，编辑栏有两行：上面一行是工具或打开的工具的面板，下面一行左侧是“取消”，右侧是“应用”或“完成”。宽度达到 38rem 时，所有内容放在一行内。无论哪种情况，打开工具时编辑栏的高度都不变，因此图片不会移动。“调整”“清理”和“水印”的设置生效时，会用一个圆点标出。

## 工具

| 工具                                  | 作用                                 | Id            |
| ------------------------------------- | ------------------------------------ | ------------- |
| [“裁剪”](./tools/crop)                | 保留四个角以内的部分                 | `crop`        |
| [“矫正”](./tools/straighten)          | 把斜着拍的照片变成平整的页面         | `perspective` |
| [“向左旋转”](./tools/rotate-and-flip) | 把图片向左旋转四分之一圈             | `rotate`      |
| [“翻转”](./tools/rotate-and-flip)     | 把图片左右翻转                       | `flip`        |
| [“调整”](./tools/adjust)              | 修改亮度和对比度                     | `adjust`      |
| [“清理”](./tools/clean-up)            | 把文档变成灰度，或没有阴影的清晰黑白 | `finish`      |
| [“遮盖”](./tools/redact)              | 用纯黑或纯白盖住一个区域             | `redact`      |
| [“水印”](./tools/watermark)           | 在整张图片上重复一行文字             | `watermark`   |

[`tools`](../reference/options#tools) 选项决定编辑栏提供哪些工具：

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

“裁剪”“矫正”“遮盖”“调整”“清理”和“水印”会打开面板来代替工具。其中一个打开时，其他工具以及“撤销”“重做”“应用”都不可用。按“完成”或 `Enter` 会把工具中的选择加入修改，按“取消此工具”或 `Esc` 则放弃它。

在面板中，图片按最终结果显示，包括“清理”和水印。“裁剪”和“矫正”显示的图片不带水印，因为水印会在它们留下的图片上重新排布；“矫正”还会显示没有黑白效果的照片，让纸张的边缘保持可见。

## 预览和应用 {#apply}

编辑时，查看器在一份约 200 万像素的图片副本上预览修改，因此处理大照片时依然迅速。放大后，预览看起来比结果更柔和。应用修改时，会在 Web Worker 中以完整分辨率或 [`maxOutputSize`](../reference/options#maxoutputsize) 计算所有修改。

应用无法中断。运行期间它会锁定控件并显示一条消息。之后结果替换显示的图片，查看器回到查看模式。如果应用失败，编辑保持打开，以便用户重试。

应用修改之后，历史记录仍会保留。用户再次点击“编辑”时，同样的修改会回来，点击“撤销”还能越过已应用的修改，一直退回到原图。一旦有内容变化，就可以再次点击“应用”，点击“取消”则回到上次应用修改后的状态。每个结果都从原图计算，所以你的代码只需要最后一个结果。如果希望每次编辑都从结果开始，请设置 [`keepHistory: false`](../reference/options#keephistory)。

## 你的代码会收到什么

| 事件     | 时机                                             |
| -------- | ------------------------------------------------ |
| `apply`  | 结果就绪时，附带 `{ blob, width, height, type }` |
| `change` | 每当用户或方法改变[状态](../reference/state)时   |
| `error`  | 图片无法加载，或某项编辑无法显示或应用时         |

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

## 什么会放弃修改

- 用户确认后的“取消”，或不询问的 [`cancel()`](../reference/methods#cancel)。
- 编辑时传入新的 `src`，或调用 [`reload()`](../reference/methods#reload)。
- 编辑时修改 `editable`。
- 应用过修改后，在编辑时关闭 [`keepHistory`](../reference/options#keephistory)。

应用之后再次传入相同的 `src` 不会有任何作用，因此结果会继续显示。[`reload()`](../reference/methods#reload) 可以恢复原图，并清除历史记录。

## 键盘

焦点在查看器上时，可以用按键撤销、重做、确认和取消。[无障碍](./accessibility#keyboard)列出了所有按键。
