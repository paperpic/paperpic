---
title: Watermark
description: How the Watermark tool of PaperPic repeats a line of text over the whole image, such as what a copy of an ID card is for, and what it cannot prevent.
---

# Watermark

A copy of an ID card or a receipt can end up anywhere, and nothing on it says what it was for. Watermark repeats a line of text over the whole image, such as "Only for the lease of 5 Main Street", so the copy is harder to use for anything else.

<Demo src="/samples/receipt.jpg" alt="A receipt" :tools="['watermark']" watermark="Only for the expense report of March" />

## Use it

1. Press Edit, then Watermark. A field takes the place of the tools, with its text selected, so typing replaces it. In this demo, the app proposes a text.
2. Write what the copy is for, up to 100 characters. The image shows the watermark as you type.
3. Press Done, or `Enter`, to keep it as one edit. Cancel this tool, or `Esc`, closes Watermark without changing anything.

While you type, the other keys write in the field, so the shortcuts of the viewer wait until Watermark closes.

Once the image has a watermark, Watermark opens with its text, so you can change it. To remove it, empty the field and press Done: the edits that came after it stay. Undo, instead, would also remove those edits.

The rows of text rise across the image in a gray at half opacity, which shows on light and dark parts alike. The size of the text follows the image, so it looks the same at any resolution, and it gets smaller when the text is too long for a row. It stays level whatever the turns and flips, and its look is fixed. Crop and Straighten show the image without it, because it is laid out again over the image they leave.

## What it does and what it does not {#limits}

- The watermark runs after every other edit, so Adjust and Clean up never fade it, and it lies over the areas of [Redact](./redact) too.
- Apply writes it into the pixels of the result, so every copy of the file carries it.
- It does not make a copy safe. It discourages reuse and shows what the copy was for, but anyone with an image editor, or an AI tool, can remove it. To hide something for good, cover it with [Redact](./redact).

The viewer keeps the source until the history ends, also after Apply, so Undo brings back the image without the watermark. Share the result of Apply, never the source. To keep the user from undoing the watermark once they apply, set [`keepHistory: false`](../../reference/options#keephistory), so each edit starts from the result.

## Propose a text {#propose}

When your app knows what the copy is for, the [`watermark`](../../reference/options#watermark) option proposes the text. Watermark opens with it while the image has no watermark, and the user can keep it, change it or remove it. The option adds no watermark by itself: the user still presses Watermark and then Done.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'An ID card',
  watermark: 'Only for the lease of 5 Main Street',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="An ID card" watermark="Only for the lease of 5 Main Street" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="An ID card" watermark="Only for the lease of 5 Main Street" />
```

:::

## From code

Watermark is in the edit bar by default, with the id `'watermark'` in [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) sets the text from code, and an empty text removes the watermark. With no tool open, it adds one edit right away. The edit mode starts only once the image loads, so make both calls on [`load`](../../reference/events#load):

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Only for the lease of 5 Main Street' })
})
```

While Watermark is open, `setWatermark()` changes the text of its field, and [`confirmTool()`](../../reference/methods#confirmtool) keeps it as one edit. With `toolbar: false`, the field is not on screen, so take the text in a field of your own. The `watermark` of the [state](../../reference/state) holds the text in effect, or the one in the field while Watermark is open.
