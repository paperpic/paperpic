---
title: AI 编程智能体
description: 如何把 PaperPic 的文档交给 Claude Code、Cursor、Copilot 等编程智能体：智能体技能、node_modules 中的文档、llms.txt 或 Context7。
---

# AI 编程智能体

靠猜测来使用 PaperPic 的编程智能体，会写出看似正确却无法运行的代码：容器没有高度、漏掉样式表，或者上传了原始图片而不是编辑后的图片。不要让它猜，把文档交给它。先从技能开始，当智能体需要完整文档时再加上其他方式。这些都是英文的，智能体读英文最准确。

## 智能体技能 {#skill}

技能告诉智能体如何设置 PaperPic、如何完成常见任务，以及需要预先考虑哪些行为。只有当任务涉及 PaperPic 时，智能体才会加载它。在你的项目中安装：

```sh
npx skills add paperpic/paperpic
```

它适用于 Claude Code、Cursor、GitHub Copilot 以及其他会读取技能的智能体。

## node_modules 中的文档 {#node-modules}

每个包都在 `dist/docs` 中附带这些页面的 Markdown 版本，与你安装的版本一致：

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

会查看 `node_modules` 的智能体无需联网就能找到它们。要让你的智能体去那里找，在它读取的说明文件（如 `AGENTS.md` 或 `CLAUDE.md`）中加一行，写上你安装的包：

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

本站把页面发布为两个面向语言模型的文件：

- [`llms.txt`](https://paperpic.dev/llms.txt) 列出每个页面及其描述和指向其 Markdown 的链接。
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) 把所有页面放在一个文件中。

每个页面也有 Markdown 版本：在地址后加上 `.md`，例如 `https://paperpic.dev/guide/getting-started.md`。

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) 通过它的 MCP 服务器，把这些文档连同设置 PaperPic 的规则一起提供给智能体。当你的智能体接入 Context7 后，让它使用 `/paperpic/paperpic` 的文档。
