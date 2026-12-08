---
title: 矫正
description: 如何用 PaperPic 的“矫正”工具把斜着拍的文档照片变成平整的页面，它如何估算宽高比，以及何时设置 aspectRatio，附在线演示。
---

# 矫正

斜着拍的文档看起来像梯形：远端的边更短，文字也是斜的。“矫正”把它还原成平整的矩形页面，就像扫描出来的一样。它在 API 中的 id 是 `perspective`。

<Demo src="/samples/receipt.jpg" alt="一张收据" :tools="['perspective']" />

## 使用方法

1. 按“编辑”，再按“矫正”。每个角都会出现一个手柄，如果查看器[找到文档](#finding-the-document)，手柄就在文档上。
2. 把位置不对的手柄拖到文档对应的角上。用面板中的缩放按钮放大后，可以精确放置。
3. 如果知道纸张，选择它的[尺寸](#paper-size)：“A4”、“信纸”或“卡片”。“自动”会估算。
4. 按“完成”或 `Enter`。查看器会显示按四个角裁剪后的平整页面。在查看器找到文档或移动某个角之前，“完成”不可用。

手柄的用法与[“裁剪”](./crop)相同：触摸屏上有放大镜，也可以先按下再点按来代替拖动，键盘上用 Tab 和方向键。这里每个角都必须正好落在纸张的角上，因此用鼠标拖动角时也会出现放大镜。四个角始终保持凸形，因此页面总能被拉平。

“矫正”显示没有[“清理”](./clean-up)黑白效果的照片，因为在清理后的页面上很难找到纸张的边缘。按“完成”后黑白会恢复，灰度则保持不变。

## 找到文档 {#finding-the-document}

打开“矫正”时，查看器会在照片中寻找文档，并把四个角放到文档上，因此可以马上按“完成”。寻找过程在浏览器中进行，只需不到一秒，在你按“完成”之前不会改变任何内容。

查看器只提议它有足够把握的结果。如果纸张与桌面难以区分，或照片中没有文档，四个角会从图片内侧开始，等待用户操作。用户已经碰过的角绝不会自己移动。

## 纸张尺寸 {#paper-size}

“矫正”的面板提供纸张尺寸，让结果采用该纸张的准确宽高比：

| 选项 | 宽高比                                                                             |
| ---- | ---------------------------------------------------------------------------------- |
| 自动 | [`aspectRatio`](../../reference/options#aspectratio)，没有时则[估算](#proportions) |
| A4   | 210 × 297 毫米，A3 和 A5 相同                                                      |
| 信纸 | 8.5 × 11 英寸，美国信纸                                                            |
| 卡片 | 85.6 × 53.98 毫米，身份证或银行卡                                                  |

尺寸只决定宽高比：它不会移动角。纵向还是横向由四个角决定，因此无需选择方向。与文档不符的尺寸会使文档变形，所以“矫正”每次打开都从“自动”开始。

当四个角都在图像的角上时，“自动”不做任何改变，而选择尺寸会让整个图像采用该纸张的宽高比。

## 宽高比 {#proportions}

照片无法告诉我们页面的真实形状，因此“矫正”会根据照片中四个角的位置估算宽高比。对于在正常距离拍摄的照片，估算效果不错，但不可能完全准确。

估算使用的是原始照片，即使先做了裁剪、旋转或应用了修改也是如此。一旦历史记录被清除，例如设置 [`keepHistory: false`](../../reference/options#keephistory) 后应用了修改，结果就会被当作新的照片，所以这种情况下请先进行矫正。

如果你知道文档的规格，把 [`aspectRatio`](../../reference/options#aspectratio) 设为宽度除以高度，结果就会采用这个宽高比：

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/invoice.jpg',
  aspectRatio: 210 / 297,
})
```

== Vue

```vue
<PaperPic src="/invoice.jpg" :aspect-ratio="210 / 297" />
```

== React

```tsx
<PaperPic src="/invoice.jpg" aspectRatio={210 / 297} />
```

:::

| 文档               | `aspectRatio`  |
| ------------------ | -------------- |
| A4 纸，纵向        | `210 / 297`    |
| US Letter 纸，纵向 | `8.5 / 11`     |
| 身份证件卡片，横向 | `85.6 / 53.98` |

横向的纸张请把数字对调，例如 `297 / 210`。宽高比作用于屏幕上显示的页面，所以如果照片是横着的，请先用[“向左旋转”](./rotate-and-flip)把它转正，再进行矫正。

## 超出照片的角

有时文档的某个角会落在照片之外。手柄始终留在图片内，因此请把这个手柄放在照片边缘上，沿着文档保留内容的那条边。最后几行会略微倾斜，估算的宽高比也会变差，这可以用 [`aspectRatio`](../../reference/options#aspectratio) 修正。

[演练场](../../playground)中有一张缺了一角的示例收据，可以试一试。

## 通过代码使用

“矫正”用 [`openTool('perspective')`](../../reference/methods#opentool) 打开，用 [`confirmTool()`](../../reference/methods#confirmtool) 或 [`cancelTool()`](../../reference/methods#canceltool) 关闭：

```ts
pic.edit()
pic.openTool('perspective')
pic.setPaper({ size: 'a4' })

// 稍后，从你自己的按钮调用
pic.confirmTool()
```

在工具打开时用 [`setPaper()`](../../reference/methods#setpaper) 选择纸张尺寸。`confirmTool()` 会等到查看器找到文档或某个角被移动，[状态](../../reference/state)的 `canConfirm` 会说明何时可以。
