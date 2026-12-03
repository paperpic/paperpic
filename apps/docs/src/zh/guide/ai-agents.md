---
title: AI 编程智能体
description: 如何让 Claude Code、Cursor、Copilot 等编程智能体读到 PaperPic 的文档：智能体技能、node_modules、llms.txt 或 Context7。
---

# AI 编程智能体

编程智能体如果只能靠猜来使用 PaperPic，写出的代码往往看起来没问题，运行时却出错：容器没有设置高度、漏引了样式表，或者上传的是原始图片而不是编辑后的图片。与其让它猜，不如直接把文档给它。先安装技能；如果智能体需要完整的文档，再配合其他方式。这些文档都是英文的，因为智能体对英文的理解最准确。

## 智能体技能 {#skill}

技能会告诉智能体如何设置 PaperPic、如何完成常见任务，以及需要提前考虑哪些行为。只有在任务涉及 PaperPic 时，智能体才会加载它。在你的项目中安装：

```sh
npx skills add paperpic/paperpic
```

它适用于 Claude Code、Cursor、GitHub Copilot 以及其他支持技能的智能体。

## node_modules 中的文档 {#node-modules}

每个包的 `dist/docs` 目录中都附带这些页面的 Markdown 版本，与你安装的版本对应：

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

会查找 `node_modules` 的智能体即使离线也能在那里找到它们。要让你的智能体去那里查阅，请在它读取的说明文件（如 `AGENTS.md` 或 `CLAUDE.md`）中加一行，注明你安装的包：

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

本站还以两个面向语言模型的文件发布全部页面：

- [`llms.txt`](https://paperpic.dev/llms.txt) 列出所有页面，并附上每页的简介和 Markdown 版本的链接。
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) 把所有页面合并到一个文件中。

每个页面也都有 Markdown 版本：在网址末尾加上 `.md` 即可，例如 `https://paperpic.dev/guide/getting-started.md`。

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) 通过其 MCP 服务器向智能体提供这些文档，同时附带设置 PaperPic 的规则。如果你的智能体已接入 Context7，让它查阅 `/paperpic/paperpic` 的文档即可。
