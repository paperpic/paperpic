---
title: Crop
description: How the Crop tool of PaperPic keeps the part of a photo that holds the document, with handles on its corners and sides, a magnifier and the keyboard.
---

# Crop

A photo of a document often shows the table, a hand or other papers around it. Crop keeps the rectangle that holds the document and drops the rest.

<Demo src="/samples/receipt.jpg" alt="A receipt" :tools="['crop']" />

## Use it

1. Press Edit, then Crop. A rectangle appears inside the image, with a handle at each corner and one in the middle of each side.
2. Drag the corners or the sides until the rectangle frames the document. The panel of Crop has zoom buttons, so you can zoom in to place them precisely.
3. Press Done, or `Enter`, to add the crop to the edits. Cancel this tool, or `Esc`, closes Crop without changing anything.

While Crop is open, the image looks as the result will, with Adjust and Clean up included. The crop is an edit like any other: Undo removes it, and Apply makes it permanent.

## Handles

- A corner moves the two sides that meet there. The handle in the middle of a side moves that side alone, even when the finger drifts along it.
- The handles stay inside the image, and the rectangle never turns inside out.
- With a finger or a pen, a magnifier shows the area under it while it drags a handle, so it does not hide where the handle lands.
- Without dragging, press a handle and then tap where it goes. The handle stays highlighted until then, the zoom buttons zoom toward it, and `Esc` lets go of it.
- With the keyboard, Tab moves between the corners and then the sides, and the arrow keys move the focused handle 1 screen pixel, or 10 with Shift. A side moves only toward the opposite one or away from it. `+` and `-` zoom toward the focused handle. Screen readers announce each move.

## Crop or Straighten?

Crop keeps a rectangle as it is. In a photo taken at an angle, the document looks like a trapezoid, and no rectangle fits it. Use [Straighten](./straighten) for those: it moves each corner on its own and flattens the page.

## From code

Crop is in the edit bar by default, with the id `'crop'` in [`tools`](../../reference/options#tools). With `toolbar: false`, open it with [`openTool()`](../../reference/methods#opentool), and close it with [`confirmTool()`](../../reference/methods#confirmtool) or [`cancelTool()`](../../reference/methods#canceltool):

```ts
pic.edit()
pic.openTool('crop')

// Later, from a button of your own
pic.confirmTool()
```
