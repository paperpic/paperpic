---
"@paperpic/core": minor
"@paperpic/vue": minor
"@paperpic/react": minor
---

Apply keeps the history of the edits, so the user can change their mind after applying. Edit goes on with the same edits, Undo goes back past the Apply as far as the original, and Cancel goes back to the last Apply. The `apply` event still carries each result, so code that saves or uploads it needs no change.

Set the new option `keepHistory` to `false` to turn this off. It is `true` by default. While the history lasts, the viewer keeps the source, so Undo can show again what Redact covered. The result leaves that out only while the area stays in the edits: if the user undoes it and applies again, the new result shows it. To keep the earlier behavior, where each Apply makes the result the image to edit, set `keepHistory: false`. Do so when the screen must not show what Redact covered once the user applies. Even then, `reload()` loads the original `src` again.

Crop, Straighten and Redact now open only once the image on display shows the current edits. After a preview failed, they could place their selection on the pixels of earlier edits, so Redact could cover the wrong area of the result.
