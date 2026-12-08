---
"@paperpic/core": minor
"@paperpic/vue": minor
"@paperpic/react": minor
---

Apply keeps the history of the edits, so the user can change their mind after applying. Edit goes on with the same edits, Undo goes back past the Apply as far as the original, and Cancel goes back to the last Apply. The `apply` event still carries each result, so code that saves or uploads it needs no change.

The new option `keepHistory`, `true` by default, turns this off. While the history lasts, the viewer keeps the source, so Undo can show again what Redact covered, although the result never contains it. To keep the earlier behavior, where each Apply makes the result the image to edit, set `keepHistory: false`. Do so when the screen must not show what Redact covered once the user applies.
