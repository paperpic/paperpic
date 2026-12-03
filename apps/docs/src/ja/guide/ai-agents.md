---
title: AI コーディングエージェント
description: Claude Code、Cursor、Copilot などのコーディングエージェントに PaperPic のドキュメントを読ませる方法。スキル、node_modules、llms.txt、Context7 の 4 つがあります。
---

# AI コーディングエージェント

コーディングエージェントは、PaperPic の使い方を推測で補うと、一見正しそうでも動かないコードを書いてしまいます。たとえば、高さのないコンテナ、スタイルシートの読み込み漏れ、編集後の画像ではなく元の画像のアップロードなどです。推測させずに済むよう、ドキュメントを渡しましょう。まずはスキルを入れ、エージェントにドキュメント全体が必要なときは、ほかの方法も組み合わせます。どの方法も英語で提供しています。エージェントが最も正確に理解できる言語だからです。

## エージェントスキル {#skill}

スキルは、PaperPic の設定方法、よくある作業の進め方、あらかじめ考慮すべき動作をエージェントに伝えます。エージェントがスキルを読み込むのは、PaperPic に関わる作業のときだけです。プロジェクトにインストールしてください。

```sh
npx skills add paperpic/paperpic
```

Claude Code、Cursor、GitHub Copilot をはじめ、スキルに対応したエージェントで使えます。

## node_modules 内のドキュメント {#node-modules}

各パッケージの `dist/docs` には、インストールしたバージョンに対応するこれらのページが Markdown 形式で含まれています。

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

`node_modules` を参照するエージェントなら、オフラインでもここで見つけられます。エージェントにここを読ませるには、`AGENTS.md` や `CLAUDE.md` など、エージェントが読む指示ファイルに、インストールしたパッケージを示す 1 行を追加します。

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

このサイトでは、言語モデル向けの 2 つのファイルでもページを公開しています。

- [`llms.txt`](https://paperpic.dev/llms.txt) には、全ページが説明と Markdown 版へのリンク付きで並んでいます。
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) には、全ページが 1 つのファイルにまとめられています。

各ページは Markdown でも読めます。`https://paperpic.dev/guide/getting-started.md` のように、URL の末尾に `.md` を付けてください。

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) は、MCP サーバーを通じて、このドキュメントを PaperPic の設定ルールとともにエージェントに提供します。エージェントで Context7 を使っている場合は、`/paperpic/paperpic` のドキュメントを参照するよう指示してください。
