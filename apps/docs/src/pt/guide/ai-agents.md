---
title: Agentes de programação
description: Como dar a documentação do PaperPic ao Claude Code, Cursor, Copilot e outros agentes, com a skill, a documentação em node_modules, llms.txt ou Context7.
---

# Agentes de programação

Um agente de programação que adivinha como o PaperPic funciona escreve código que parece certo e falha: um contêiner sem altura, a folha de estilos esquecida, ou a imagem original enviada no lugar da editada. Dê a documentação a ele. Comece pela skill, e adicione outro caminho quando o agente precisar da documentação completa. Todos estão em inglês, a língua que os agentes leem melhor.

## A skill do agente {#skill}

A skill explica ao agente como configurar o PaperPic, como fazer as tarefas comuns e com qual comportamento contar. O agente só a carrega quando uma tarefa envolve o PaperPic. Instale-a no seu projeto:

```sh
npx skills add paperpic/paperpic
```

Ela funciona com Claude Code, Cursor, GitHub Copilot e os outros agentes que leem skills.

## A documentação em node_modules {#node-modules}

Cada pacote traz estas páginas em Markdown, em `dist/docs`, para a versão instalada:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Os agentes que procuram em `node_modules` as encontram sem rede. Para levar o seu até lá, adicione uma linha às instruções que ele lê, como `AGENTS.md` ou `CLAUDE.md`, com o pacote instalado:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

O site publica suas páginas em dois arquivos feitos para modelos de linguagem:

- [`llms.txt`](https://paperpic.dev/llms.txt) lista cada página com sua descrição e um link para o seu Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) reúne todas as páginas em um arquivo.

Cada página também está disponível em Markdown: adicione `.md` ao endereço, como `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

O [Context7](https://context7.com/paperpic/paperpic) entrega esta documentação aos agentes pelo seu servidor MCP, junto com regras para configurar o PaperPic. Quando o seu agente tiver o Context7, peça que ele use a documentação de `/paperpic/paperpic`.
