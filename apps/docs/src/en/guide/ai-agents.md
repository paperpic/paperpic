---
title: AI coding agents
description: How to give Claude Code, Cursor, Copilot and other coding agents the PaperPic docs, with the agent skill, the docs in node_modules, llms.txt or Context7.
---

# AI coding agents

A coding agent that guesses how PaperPic works writes code that looks right and fails: a container without a height, a missing stylesheet, or the original image uploaded instead of the edited one. Give it the docs instead. Start with the skill, and add another way when the agent needs the full docs. Each one is in English, which agents read best.

## The agent skill {#skill}

The skill tells the agent how to set PaperPic up, how to do the common tasks, and which behavior to plan for. The agent loads it only when a task touches PaperPic. Install it in your project:

```sh
npx skills add paperpic/paperpic
```

It works with Claude Code, Cursor, GitHub Copilot and the other agents that read skills.

## The docs in node_modules {#node-modules}

Each package ships these pages in Markdown, in `dist/docs`, for the version you installed:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Agents that look in `node_modules` find them without the network. To point yours there, add a line to the instructions it reads, such as `AGENTS.md` or `CLAUDE.md`, with the package you installed:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

The site publishes its pages in two files made for language models:

- [`llms.txt`](https://paperpic.dev/llms.txt) lists every page with its description and a link to its Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) holds every page in one file.

Each page is also available in Markdown: add `.md` to its address, such as `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

[Context7](https://context7.com/paperpic/paperpic) serves these docs to agents through its MCP server, together with rules for setting PaperPic up. Once your agent has Context7, ask it to use the docs of `/paperpic/paperpic`.
