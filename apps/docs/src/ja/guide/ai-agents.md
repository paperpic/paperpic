---
title: AI コーディングエージェント
description: Claude Code、Cursor、Copilot などのコーディングエージェントに PaperPic のドキュメントを渡す方法。スキル、node_modules 内のドキュメント、llms.txt、Context7 を使います。
---

# AI コーディングエージェント

PaperPic の動きを推測で書くコーディングエージェントは、正しく見えても動かないコードを書きます。高さのないコンテナ、読み込み忘れのスタイルシート、編集後ではなく元の画像のアップロードなどです。推測させずにドキュメントを渡しましょう。まずスキルから始め、エージェントがドキュメント全体を必要とするときに別の方法を加えます。どれも英語で、エージェントが最もよく読める言語です。

## エージェントスキル {#skill}

スキルは、PaperPic の設定方法、よくある作業の進め方、想定しておくべき動作をエージェントに伝えます。エージェントは PaperPic に関わる作業のときだけ読み込みます。プロジェクトにインストールします。

```sh
npx skills add paperpic/paperpic
```

Claude Code、Cursor、GitHub Copilot など、スキルを読むエージェントで使えます。

## node_modules 内のドキュメント {#node-modules}

各パッケージは、インストールしたバージョンのこれらのページを Markdown で `dist/docs` に同梱しています。

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

`node_modules` を調べるエージェントは、ネットワークなしでこれを見つけます。エージェントにそこを読ませるには、`AGENTS.md` や `CLAUDE.md` など、エージェントが読む指示に、インストールしたパッケージを書いた 1 行を加えます。

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

このサイトは、言語モデル向けの 2 つのファイルでページを公開しています。

- [`llms.txt`](https://paperpic.dev/llms.txt) は、各ページを説明と Markdown へのリンク付きで一覧にします。
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) は、すべてのページを 1 つのファイルにまとめます。

各ページは Markdown でも読めます。`https://paperpic.dev/guide/getting-started.md` のように、アドレスに `.md` を付けます。

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) は、MCP サーバーを通じてこのドキュメントを、PaperPic の設定ルールとあわせてエージェントに届けます。エージェントに Context7 があれば、`/paperpic/paperpic` のドキュメントを使うよう頼みます。
