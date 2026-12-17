---
"@paperpic/core": minor
"@paperpic/vue": minor
"@paperpic/react": minor
---

Add Watermark, a tool that repeats a line of text over the whole image, such as what a copy of an identity card is for. The user writes the text in a field of the edit bar, and the result carries it in its pixels after every other edit. The `watermark` option proposes a text that the user can keep, change or remove, and `setWatermark()` sets it from code. `getState().watermark` reports it, and the new labels `watermark`, `watermarkHint` and `watermarkText` name the button and the field. The tool id is `'watermark'`, and it joins the edit bar by default: pass `tools` without it to leave it out.

Code that types a whole `PaperPicLabels` or `PaperPicIcons` object needs the new keys, and a `switch` that covers every `ToolId` needs a `'watermark'` case.
