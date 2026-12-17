---
title: ラベル
description: PaperPic のインターフェースのすべてのテキストと、そのキーと英語のデフォルト値。コンポーネントの翻訳や言い回しの変更に使います。
---

# ラベル

ラベルは、コンポーネントが表示するテキストと、スクリーンリーダーに読み上げるテキストです。デフォルトは英語です。変えたいものだけを [`labels`](./options#labels) オプションに渡せば、ほかは英語のままです。

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  labels: {
    apply: '適用',
    cancel: 'キャンセル',
    zoomLevel: percent => `ズーム ${percent}%`,
  },
})
```

5 つのラベルは、テキストに値を含むため関数です。関数は作るたびに新しくなり、ビューアーは新しい関数を変更として扱うので、関数を含むラベルはレンダーのたびではなく 1 回だけ作成してください。

| キー                | 英語                                                             | 用途                                                                         |
| ------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `adjust`            | Adjust                                                           | 明るさとコントラストの目盛りを開くボタン                                     |
| `adjustmentLevel`   | Brightness +30                                                   | 名前と -100 から 100 の値の関数。「調整」の目盛りを動かしたあとに読み上げ    |
| `adjustUnavailable` | Not available in black and white                                 | 白黒のときの「調整」の説明。その間「調整」は使えません                       |
| `applied`           | Changes applied                                                  | 変更が適用されたときに読み上げ                                               |
| `apply`             | Apply                                                            | 変更を適用するボタン                                                         |
| `applyError`        | The changes could not be applied                                 | 適用に失敗したときに表示                                                     |
| `brightness`        | Brightness                                                       | 「調整」で明るさを選ぶボタンと、その目盛りの名前                             |
| `cancel`            | Cancel                                                           | 編集モードを終えるボタン                                                     |
| `cancelTool`        | Cancel this tool                                                 | ツールを閉じて変更を破棄するボタン                                           |
| `confirm`           | Done                                                             | ツールを閉じて変更を残すボタン                                               |
| `contrast`          | Contrast                                                         | 「調整」でコントラストを選ぶボタンと、その目盛りの名前                       |
| `cornerBottomLeft`  | Bottom left corner                                               | 角のハンドルの名前                                                           |
| `cornerBottomRight` | Bottom right corner                                              | 角のハンドルの名前                                                           |
| `cornerKeys`        | Arrow keys move it, 10 times further with Shift. Enter finishes. | 角や辺のハンドルの説明。キーの働きと、Enter で完了すること                   |
| `cornerMoved`       | Top left corner: 120, 80                                         | ハンドルと画像のピクセル単位の位置の関数。角や辺を動かしたあとに読み上げ     |
| `cornerSelected`    | Top left corner: tap where it goes                               | ハンドルの関数。角か辺のハンドルを押すと、タップで移動するまで表示し読み上げ |
| `cornerTopLeft`     | Top left corner                                                  | 角のハンドルの名前                                                           |
| `cornerTopRight`    | Top right corner                                                 | 角のハンドルの名前                                                           |
| `crop`              | Crop                                                             | 「切り抜き」ボタン                                                           |
| `cropHint`          | Drag the corners or the sides                                    | 「切り抜き」での操作の説明                                                   |
| `discard`           | Discard                                                          | 変更を失うことを確定するボタン                                               |
| `discardQuestion`   | Discard your changes?                                            | 変更を失う前の確認                                                           |
| `download`          | Download                                                         | ダウンロードボタン                                                           |
| `edit`              | Edit                                                             | 編集を始めるボタン                                                           |
| `editBar`           | Editing controls                                                 | スクリーンリーダー向けの編集バーの名前                                       |
| `editing`           | Editing                                                          | 編集モードが始まったときに読み上げ                                           |
| `finish`            | Clean up                                                         | 「クリーンアップ」ボタンと、その仕上げの選択の名前                           |
| `finishGray`        | Gray                                                             | 「クリーンアップ」でグレーを選びます                                         |
| `finishLevel`       | Sensitivity 50%                                                  | パーセントの関数。「クリーンアップ」の目盛りを動かしたあとに読み上げ         |
| `finishMono`        | Black and white                                                  | 「クリーンアップ」で白黒を選びます                                           |
| `finishOriginal`    | Original                                                         | 「クリーンアップ」で元の色調を選び、オフにします                             |
| `finishSensitivity` | Sensitivity                                                      | 「クリーンアップ」の目盛りの名前                                             |
| `fitHeight`         | Fit to height                                                    | 画像の高さを合わせるボタン                                                   |
| `fitWidth`          | Fit to width                                                     | 画像の幅を合わせるボタン                                                     |
| `flip`              | Flip                                                             | 「反転」ボタン                                                               |
| `inUse`             | In use                                                           | 「調整」または「クリーンアップ」の設定が有効な間の説明。ドットで表示されます |
| `keepEditing`       | Keep editing                                                     | 変更を失わずに編集に戻るボタン                                               |
| `loadError`         | The image could not be loaded                                    | 画像を読み込めないときに表示                                                 |
| `loading`           | Loading image                                                    | 画像の読み込み中に表示                                                       |
| `paper`             | Paper size                                                       | 「傾き補正」の用紙サイズの選択の名前                                         |
| `paperA4`           | A4                                                               | 「傾き補正」で A4 を選びます                                                 |
| `paperAuto`         | Auto                                                             | 「傾き補正」で自動の縦横比を選びます                                         |
| `paperCard`         | Card                                                             | 「傾き補正」で身分証や銀行カードのサイズを選びます                           |
| `paperLetter`       | Letter                                                           | 「傾き補正」で US レターを選びます                                           |
| `perspective`       | Straighten                                                       | 「傾き補正」ボタン                                                           |
| `perspectiveFound`  | Document found. Check its corners                                | 「傾き補正」が文書を見つけたときに表示され、読み上げられる                   |
| `perspectiveHint`   | Drag each corner to a corner of the document                     | 「傾き補正」での操作の説明                                                   |
| `previewError`      | The changes could not be shown                                   | 変更を表示できないときに表示                                                 |
| `processing`        | Applying changes                                                 | 適用の実行中に表示                                                           |
| `redact`            | Redact                                                           | 「塗りつぶし」ボタンと、その色の選択の名前                                   |
| `redactAngle`       | Angle 12°                                                        | 角度 (度) の関数。「塗りつぶし」の領域を回転したあとに読み上げます           |
| `redactArea`        | Area                                                             | 「塗りつぶし」の領域。全体を動かします                                       |
| `redactBlack`       | Black                                                            | 「塗りつぶし」で黒を選びます                                                 |
| `redactHint`        | Draw an area over what to hide                                   | 「塗りつぶし」ですること                                                     |
| `redactTurn`        | Turn                                                             | 「塗りつぶし」の領域を回転するハンドル                                       |
| `redactTurnKeys`    | Arrow keys turn it 1 degree, or 10 with Shift. Enter finishes.   | 領域を回転するハンドルの説明。キーの働きと、Enter で完了すること             |
| `redactWhite`       | White                                                            | 「塗りつぶし」で白を選びます                                                 |
| `redo`              | Redo                                                             | 「やり直す」ボタン                                                           |
| `rotateLeft`        | Rotate left                                                      | 編集バーの回転ボタン、および読み取り専用ビューアーの 2 つの回転ボタンの一方  |
| `rotateRight`       | Rotate right                                                     | 読み取り専用ビューアーのもう一方の回転ボタン                                 |
| `sideBottom`        | Bottom side                                                      | 「切り抜き」の辺のハンドルの名前                                             |
| `sideLeft`          | Left side                                                        | 「切り抜き」の辺のハンドルの名前                                             |
| `sideRight`         | Right side                                                       | 「切り抜き」の辺のハンドルの名前                                             |
| `sideTop`           | Top side                                                         | 「切り抜き」の辺のハンドルの名前                                             |
| `toolbar`           | Image controls                                                   | スクリーンリーダー向けのツールバーの名前                                     |
| `undo`              | Undo                                                             | 「元に戻す」ボタン                                                           |
| `viewer`            | Image viewer                                                     | スクリーンリーダー向けの、画像を表示する領域の名前                           |
| `watermark`         | Watermark                                                        | 「透かし」ボタン                                                             |
| `watermarkHint`     | What is this copy for?                                           | 「透かし」の空の入力欄に、何を書くかの例として表示されます                   |
| `watermarkText`     | Watermark text                                                   | スクリーンリーダー向けの「透かし」の入力欄の名前                             |
| `zoomIn`            | Zoom in                                                          | 「拡大」ボタン。ツールバーと、「切り抜き」と「傾き補正」のパネルにあります   |
| `zoomLevel`         | Zoom 150%                                                        | パーセントの関数。ツールバーかキーボードでズームしたあとに読み上げ           |
| `zoomOut`           | Zoom out                                                         | 「縮小」ボタン。ツールバーと、「切り抜き」と「傾き補正」のパネルにあります   |
