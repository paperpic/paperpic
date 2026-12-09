---
"@paperpic/core": minor
"@paperpic/vue": minor
"@paperpic/react": minor
---

Crop has a handle in the middle of each side, which moves that side alone, even when the finger drifts along it. A corner still moves the two sides that meet there. The sides work like the corners: drag them, press one and then tap where it goes, or move them with the arrow keys, after the corners in the order of Tab.

Their labels are `sideTop`, `sideRight`, `sideBottom` and `sideLeft`, which also name them in `data-paperpic-control`. A translation typed as a whole `PaperPicLabels` needs these four too. The default of `cropHint` is now "Drag the corners or the sides".
