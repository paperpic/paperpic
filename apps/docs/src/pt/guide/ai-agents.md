---
title: Agentes de programação
description: Como dar a documentação do PaperPic ao Claude Code, Cursor, Copilot e outros agentes, com a skill, node_modules, llms.txt ou Context7.
---

# Agentes de programação

Quando um agente de programação precisa adivinhar como o PaperPic funciona, ele escreve código que parece certo, mas não funciona: um contêiner sem altura, uma folha de estilos esquecida ou a imagem original enviada no lugar da editada. Para que ele não precise adivinhar, dê a documentação a ele. Comece pela skill e, se o agente precisar da documentação completa, adicione uma das outras opções. Todas estão em inglês, o idioma que os agentes entendem melhor.

## A skill do agente {#skill}

A skill explica ao agente como configurar o PaperPic, como fazer as tarefas mais comuns e com quais comportamentos ele deve contar. O agente só a carrega quando uma tarefa envolve o PaperPic. Instale-a no seu projeto:

```sh
npx skills add paperpic/paperpic
```

Ela funciona com Claude Code, Cursor, GitHub Copilot e qualquer outro agente compatível com skills.

## A documentação em node_modules {#node-modules}

Cada pacote inclui estas páginas em Markdown, em `dist/docs`, referentes à versão que você instalou:

```txt
node_modules/@paperpic/core/dist/docs/
├── examples/
├── guide/
└── reference/
```

Os agentes que procuram em `node_modules` encontram as páginas ali, mesmo sem internet. Para que o seu as consulte, adicione às instruções que ele lê, como `AGENTS.md` ou `CLAUDE.md`, uma linha com o pacote instalado:

```md
The PaperPic docs are in node_modules/@paperpic/vue/dist/docs.
```

## llms.txt {#llms-txt}

O site também publica suas páginas em dois arquivos pensados para modelos de linguagem:

- [`llms.txt`](https://paperpic.dev/llms.txt) lista todas as páginas, cada uma com sua descrição e um link para a versão em Markdown.
- [`llms-full.txt`](https://paperpic.dev/llms-full.txt) reúne todas as páginas em um único arquivo.

Você também pode ler qualquer página em Markdown: adicione `.md` ao endereço dela, como `https://paperpic.dev/guide/getting-started.md`.

## Context7 {#context7}

O [Context7](https://context7.com/paperpic/paperpic) disponibiliza esta documentação aos agentes pelo seu servidor MCP, junto com regras para configurar o PaperPic. Se o seu agente já usa o Context7, peça que ele consulte a documentação de `/paperpic/paperpic`.
